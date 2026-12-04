import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  clearL1Cache,
  getCacheStats,
  invalidateCacheTags,
  withCache,
} from "../cache/redis";
import {
  checkPrismaHealth,
  getPrismaMetrics,
  getReadPrisma,
  getShardPrisma,
  withTransaction,
} from "../prisma";
import { checkRateLimit, resetMemoryRateLimiter } from "../rate-limit/limiter";
import {
  buildShardKey,
  getShardIndex,
  parseCsvList,
} from "../sharding/consistentHash";
import { GET as getHealth } from "../../src/app/api/health/route";
import { GET as getProducts } from "../../src/app/api/products/route";
import { POST as invalidateCacheRoute } from "../../src/app/api/cache/invalidate/route";

const globalWithPrisma = globalThis as unknown as {
  prisma?: unknown;
  prismaReadClients?: unknown;
  prismaShardClients?: unknown;
};

const originalEnv = {
  POSTGRES_PRISMA_URL: process.env.POSTGRES_PRISMA_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  DATABASE_READ_URLS: process.env.DATABASE_READ_URLS,
  DATABASE_SHARD_URLS: process.env.DATABASE_SHARD_URLS,
  UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
  UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
  UPSTASH_REDIS_SHARDS: process.env.UPSTASH_REDIS_SHARDS,
  CACHE_INVALIDATION_SECRET: process.env.CACHE_INVALIDATION_SECRET,
};

function restoreEnv() {
  for (const [key, val] of Object.entries(originalEnv)) {
    if (val === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = val;
    }
  }
}

beforeEach(() => {
  clearL1Cache();
  resetMemoryRateLimiter();
  delete process.env.POSTGRES_PRISMA_URL;
  delete process.env.DATABASE_URL;
  delete process.env.DATABASE_READ_URLS;
  delete process.env.DATABASE_SHARD_URLS;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.UPSTASH_REDIS_SHARDS;
  delete process.env.CACHE_INVALIDATION_SECRET;
  delete globalWithPrisma.prisma;
  delete globalWithPrisma.prismaReadClients;
  delete globalWithPrisma.prismaShardClients;
});

afterEach(() => {
  clearL1Cache();
  resetMemoryRateLimiter();
  delete globalWithPrisma.prisma;
  delete globalWithPrisma.prismaReadClients;
  delete globalWithPrisma.prismaShardClients;
  restoreEnv();
});

describe("Consistent hashing & shard helpers", () => {
  test("getShardIndex is deterministic and bounded", () => {
    assert.equal(getShardIndex("women", 1), 0);
    assert.equal(getShardIndex("women", 0), 0);

    const a = getShardIndex("user-123", 4);
    const b = getShardIndex("user-123", 4);
    assert.equal(a, b);
    assert.ok(a >= 0 && a < 4);

    assert.equal(buildShardKey("products", 2, "list"), "shard:2:products:list");
    assert.deepEqual(parseCsvList(" a , , b "), ["a", "b"]);
  });
});

describe("L1/L2 sharded cache", () => {
  test("withCache coalesces concurrent misses, serves L1 hits, and invalidates by tag", async () => {
    let fetchCount = 0;
    const fetcher = async () => {
      fetchCount += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return { items: [1, 2, 3] };
    };

    const [first, second] = await Promise.all([
      withCache("k1", fetcher, {
        namespace: "products",
        shardKey: "women",
        tags: ["products", "category:women"],
        ttlSeconds: 60,
      }),
      withCache("k1", fetcher, {
        namespace: "products",
        shardKey: "women",
        tags: ["products", "category:women"],
        ttlSeconds: 60,
      }),
    ]);

    assert.equal(fetchCount, 1);
    assert.equal(first.source, "origin");
    assert.deepEqual(second.data, { items: [1, 2, 3] });

    const third = await withCache("k1", fetcher, {
      namespace: "products",
      shardKey: "women",
      tags: ["products", "category:women"],
      ttlSeconds: 60,
    });
    assert.equal(third.source, "l1");
    assert.equal(fetchCount, 1);

    const removed = await invalidateCacheTags(["category:women"]);
    assert.equal(removed, 1);

    const fourth = await withCache("k1", fetcher, {
      namespace: "products",
      shardKey: "women",
      tags: ["products", "category:women"],
      ttlSeconds: 60,
    });
    assert.equal(fourth.source, "origin");
    assert.equal(fetchCount, 2);
    assert.ok(getCacheStats().l1Hits >= 1);
  });
});

describe("Rate limiter with memory fallback", () => {
  test("allows requests within window and blocks above threshold", async () => {
    const config = { requests: 2, windowSeconds: 60 };
    const r1 = await checkRateLimit("10.0.0.1", "test:route", config);
    const r2 = await checkRateLimit("10.0.0.1", "test:route", config);
    const r3 = await checkRateLimit("10.0.0.1", "test:route", config);

    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 1);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 0);
    assert.equal(r3.allowed, false);
    assert.ok((r3.retryAfter ?? 0) >= 1);
  });
});

describe("Prisma advanced helpers & API integration", () => {
  test("getReadPrisma and getShardPrisma fall back to primary when single DB", () => {
    const fakePrimary = { tag: "primary" };
    globalWithPrisma.prisma = fakePrimary;

    assert.equal(getReadPrisma(), fakePrimary);
    const shard = getShardPrisma("order-99");
    assert.equal(shard.client, fakePrimary);
    assert.equal(shard.shardCount, 1);
    assert.equal(shard.shardIndex, 0);
  });

  test("withTransaction retries transient P2034 serialization errors", async () => {
    let attempts = 0;
    const fakeClient = {
      $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
        attempts += 1;
        if (attempts < 2) {
          throw Object.assign(new Error("serialization failure"), {
            code: "P2034",
          });
        }
        return fn({});
      },
    };

    const result = await withTransaction(async () => "committed", {
      maxRetries: 2,
      client: fakeClient as never,
    });
    assert.equal(result, "committed");
    assert.equal(attempts, 2);
  });

  test("checkPrismaHealth and /api/health?details=true report cache & metrics", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    globalWithPrisma.prisma = {
      $queryRaw: async () => [{ "?column?": 1 }],
    };

    const health = await checkPrismaHealth();
    assert.equal(health.status, "connected");
    assert.equal(health.shards, 1);

    const res = await getHealth(
      new NextRequest("http://localhost:5000/api/health?details=true"),
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.ok, true);
    assert.ok(body.cache);
    assert.ok(body.prisma);
    assert.ok(typeof getPrismaMetrics().totalQueries === "number");
  });

  test("/api/products sets cache & rate limit headers and /api/cache/invalidate validates secret", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    process.env.CACHE_INVALIDATION_SECRET = "top-secret-token";
    let dbCalls = 0;
    globalWithPrisma.prisma = {
      product: {
        findMany: async () => {
          dbCalls += 1;
          return [];
        },
        count: async () => 0,
      },
    };

    const req = new NextRequest(
      "http://localhost:5000/api/products?category=Women&limit=5",
    );
    const first = await getProducts(req);
    assert.equal(first.status, 200);
    assert.equal(first.headers.get("X-Cache"), "ORIGIN");
    assert.ok(first.headers.get("X-RateLimit-Limit"));

    const second = await getProducts(req);
    assert.equal(second.status, 200);
    assert.equal(second.headers.get("X-Cache"), "L1");
    assert.equal(dbCalls, 1);

    const unauth = await invalidateCacheRoute(
      new NextRequest("http://localhost:5000/api/cache/invalidate", {
        method: "POST",
      }),
    );
    assert.equal(unauth.status, 401);

    const auth = await invalidateCacheRoute(
      new NextRequest("http://localhost:5000/api/cache/invalidate", {
        method: "POST",
        headers: {
          authorization: "Bearer top-secret-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({ tags: ["products"] }),
      }),
    );
    assert.equal(auth.status, 200);
    const third = await getProducts(req);
    assert.equal(third.headers.get("X-Cache"), "ORIGIN");
    assert.equal(dbCalls, 2);
  });
});
