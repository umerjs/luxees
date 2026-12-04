import { NextResponse } from "next/server";
import { getShardedRedis } from "../cache/redis";

export interface RateLimitConfig {
  requests: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfter?: number;
  backend: "redis" | "memory";
}

export const RATE_LIMIT_TIERS = {
  PUBLIC_READ: { requests: 120, windowSeconds: 60 },
  PUBLIC_STRICT: { requests: 20, windowSeconds: 60 },
  AUTH: { requests: 10, windowSeconds: 60 },
  CHECKOUT: { requests: 10, windowSeconds: 60 },
  ADMIN: { requests: 60, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitConfig>;

const MAX_MEMORY_BUCKETS = 5_000;
const REDIS_FAILURE_THRESHOLD = 3;
const REDIS_RECOVERY_WINDOW_MS = 60_000;

const globalForLimiter = globalThis as unknown as {
  luxeesMemoryRateBuckets?: Map<string, number[]>;
  luxeesLimiterRedisFailures?: number;
  luxeesLimiterLastFailure?: number;
};

function getMemoryBuckets(): Map<string, number[]> {
  if (!globalForLimiter.luxeesMemoryRateBuckets) {
    globalForLimiter.luxeesMemoryRateBuckets = new Map();
  }
  return globalForLimiter.luxeesMemoryRateBuckets;
}

function isRedisCircuitOpen(): boolean {
  const last = globalForLimiter.luxeesLimiterLastFailure ?? 0;
  if (Date.now() - last > REDIS_RECOVERY_WINDOW_MS) {
    globalForLimiter.luxeesLimiterRedisFailures = 0;
    return false;
  }
  return (
    (globalForLimiter.luxeesLimiterRedisFailures ?? 0) >=
    REDIS_FAILURE_THRESHOLD
  );
}

function recordRedisFailure(): void {
  globalForLimiter.luxeesLimiterRedisFailures =
    (globalForLimiter.luxeesLimiterRedisFailures ?? 0) + 1;
  globalForLimiter.luxeesLimiterLastFailure = Date.now();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    "127.0.0.1"
  );
}

function checkMemoryRateLimit(
  bucketKey: string,
  config: RateLimitConfig,
  nowSec: number,
): RateLimitResult {
  const buckets = getMemoryBuckets();
  const windowStart = nowSec - config.windowSeconds;

  const existing = (buckets.get(bucketKey) ?? []).filter(
    (ts) => ts > windowStart,
  );

  if (existing.length >= config.requests) {
    const oldest = existing[0] ?? nowSec;
    const resetAt = oldest + config.windowSeconds;
    buckets.set(bucketKey, existing);
    return {
      allowed: false,
      limit: config.requests,
      remaining: 0,
      resetAt,
      retryAfter: Math.max(1, resetAt - nowSec),
      backend: "memory",
    };
  }

  if (buckets.size >= MAX_MEMORY_BUCKETS && !buckets.has(bucketKey)) {
    const oldestBucket = buckets.keys().next().value;
    if (oldestBucket !== undefined) buckets.delete(oldestBucket);
  }

  existing.push(nowSec);
  buckets.set(bucketKey, existing);

  return {
    allowed: true,
    limit: config.requests,
    remaining: Math.max(0, config.requests - existing.length),
    resetAt: nowSec + config.windowSeconds,
    backend: "memory",
  };
}

export async function checkRateLimit(
  identifier: string,
  endpoint: string,
  config: RateLimitConfig = RATE_LIMIT_TIERS.PUBLIC_READ,
): Promise<RateLimitResult> {
  const nowSec = Math.floor(Date.now() / 1000);
  const bucketKey = `ratelimit:${endpoint}:${identifier}`;

  const { redis } = getShardedRedis(`${endpoint}:${identifier}`);
  if (!redis || isRedisCircuitOpen()) {
    return checkMemoryRateLimit(bucketKey, config, nowSec);
  }

  const windowStart = nowSec - config.windowSeconds;
  try {
    await redis.zremrangebyscore(bucketKey, 0, windowStart);
    const currentCount = await redis.zcard(bucketKey);

    if (currentCount >= config.requests) {
      const oldest = (await redis.zrange(bucketKey, 0, 0, {
        withScores: true,
      })) as Array<{ score: number; member: string }>;
      const resetAt =
        oldest.length > 0
          ? Math.ceil(oldest[0].score + config.windowSeconds)
          : nowSec + config.windowSeconds;

      return {
        allowed: false,
        limit: config.requests,
        remaining: 0,
        resetAt,
        retryAfter: Math.max(1, resetAt - nowSec),
        backend: "redis",
      };
    }

    const member = `${nowSec}:${crypto.randomUUID().slice(0, 8)}`;
    await redis.zadd(bucketKey, { score: nowSec, member });
    await redis.expire(bucketKey, config.windowSeconds + 10);

    return {
      allowed: true,
      limit: config.requests,
      remaining: Math.max(0, config.requests - currentCount - 1),
      resetAt: nowSec + config.windowSeconds,
      backend: "redis",
    };
  } catch {
    recordRedisFailure();
    return checkMemoryRateLimit(bucketKey, config, nowSec);
  }
}

export async function checkApiRateLimit(
  request: Request,
  endpoint: string,
  config: RateLimitConfig = RATE_LIMIT_TIERS.PUBLIC_READ,
  userId?: string | null,
): Promise<RateLimitResult> {
  const ip = getClientIp(request);
  const identifier = userId ? `user:${userId}:${ip}` : `ip:${ip}`;
  return checkRateLimit(identifier, endpoint, config);
}

export function buildRateLimitHeaders(
  result: RateLimitResult,
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetAt),
    "X-RateLimit-Backend": result.backend,
  };
  if (result.retryAfter !== undefined) {
    headers["Retry-After"] = String(result.retryAfter);
  }
  return headers;
}

export function rateLimitExceededResponse(
  result: RateLimitResult,
): NextResponse {
  return NextResponse.json(
    {
      error: "Too many requests. Please try again later.",
      retryAfter: result.retryAfter ?? 60,
    },
    {
      status: 429,
      headers: buildRateLimitHeaders(result),
    },
  );
}

export function resetMemoryRateLimiter(): void {
  getMemoryBuckets().clear();
  globalForLimiter.luxeesLimiterRedisFailures = 0;
  globalForLimiter.luxeesLimiterLastFailure = 0;
}
