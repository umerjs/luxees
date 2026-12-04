import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { getPrisma, isPrismaConfigured, prisma } from "../prisma";
import {
  getProductByIdPrisma,
  getProductBySlugOrIdServer,
  listProductsPrisma,
} from "../products/queries";
import {
  getProductReviewsServer,
  getReviewSummaryServer,
} from "../reviews/queries";
import {
  getCustomerOrderByIdPrisma,
  getCustomerOrdersPrisma,
} from "../orders/queries";
import { OrderError } from "../orders/types";
import { getCartSummaryPrisma } from "../cart/queries";
import {
  getAddressesByUserIdPrisma,
  getProfileByIdPrisma,
} from "../customers/queries";
import { CustomerDataError } from "../customers/types";
import { GET as getHealth } from "../../src/app/api/health/route";
import { GET as getProducts } from "../../src/app/api/products/route";
import { GET as getProductBySlugRoute } from "../../src/app/api/products/[slug]/route";

const globalWithPrisma = globalThis as unknown as { prisma?: unknown };

const originalEnv = {
  DIRECT_URL: process.env.DIRECT_URL,
  PRISMA_MIGRATE_URL: process.env.PRISMA_MIGRATE_URL,
  POSTGRES_PRISMA_URL: process.env.POSTGRES_PRISMA_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  NODE_ENV: process.env.NODE_ENV,
};

function restoreEnv() {
  if (originalEnv.DIRECT_URL === undefined) {
    delete process.env.DIRECT_URL;
  } else {
    process.env.DIRECT_URL = originalEnv.DIRECT_URL;
  }

  if (originalEnv.PRISMA_MIGRATE_URL === undefined) {
    delete process.env.PRISMA_MIGRATE_URL;
  } else {
    process.env.PRISMA_MIGRATE_URL = originalEnv.PRISMA_MIGRATE_URL;
  }

  if (originalEnv.POSTGRES_PRISMA_URL === undefined) {
    delete process.env.POSTGRES_PRISMA_URL;
  } else {
    process.env.POSTGRES_PRISMA_URL = originalEnv.POSTGRES_PRISMA_URL;
  }

  if (originalEnv.DATABASE_URL === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = originalEnv.DATABASE_URL;
  }

  if (originalEnv.NODE_ENV === undefined) {
    delete (process.env as Record<string, string | undefined>).NODE_ENV;
  } else {
    (process.env as Record<string, string | undefined>).NODE_ENV =
      originalEnv.NODE_ENV;
  }
}

beforeEach(() => {
  delete process.env.DIRECT_URL;
  delete process.env.PRISMA_MIGRATE_URL;
  delete process.env.POSTGRES_PRISMA_URL;
  delete process.env.DATABASE_URL;
  delete globalWithPrisma.prisma;
});

afterEach(() => {
  delete globalWithPrisma.prisma;
  restoreEnv();
});

describe("Prisma configuration and lazy initialization", () => {
  test("isPrismaConfigured reflects POSTGRES_PRISMA_URL and DATABASE_URL", () => {
    assert.equal(isPrismaConfigured(), false);

    process.env.POSTGRES_PRISMA_URL = "   ";
    assert.equal(isPrismaConfigured(), false);

    process.env.DATABASE_URL = "postgresql://user:pass@localhost:5432/db";
    assert.equal(isPrismaConfigured(), true);

    delete process.env.DATABASE_URL;
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    assert.equal(isPrismaConfigured(), true);
  });

  test("getPrisma and prisma proxy throw clear error when unconfigured", () => {
    assert.throws(
      () => getPrisma(),
      /POSTGRES_PRISMA_URL or DATABASE_URL is required to initialize Prisma\./,
    );
    assert.throws(
      () => prisma.product,
      /POSTGRES_PRISMA_URL or DATABASE_URL is required to initialize Prisma\./,
    );
  });

  test("getPrisma reuses singleton client in production mode", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";

    const first = getPrisma();
    const second = getPrisma();
    assert.equal(first, second);
    assert.equal(typeof prisma.product.findMany, "function");
  });

  test("prisma.config.ts falls back past empty POSTGRES_PRISMA_URL to DATABASE_URL", async () => {
    process.env.DIRECT_URL = "";
    process.env.PRISMA_MIGRATE_URL = "";
    process.env.POSTGRES_PRISMA_URL = "";
    process.env.DATABASE_URL = "postgresql://user:pass@db.example.com:5432/app";

    const mod = await import(`../../prisma.config.ts?t=${Date.now()}`);
    assert.equal(
      mod.default.datasource.url,
      "postgresql://user:pass@db.example.com:5432/app",
    );
  });
});

describe("Prisma product queries", () => {
  test("listProductsPrisma applies filters, clamps limit, ignores NaN/whitespace, and normalizes rows", async () => {
    let receivedFindManyArgs: Record<string, unknown> | undefined;
    const createdAt = new Date("2026-01-01T00:00:00.000Z");

    globalWithPrisma.prisma = {
      product: {
        findMany: async (args: Record<string, unknown>) => {
          receivedFindManyArgs = args;
          return [
            {
              id: "11111111-1111-4111-8111-111111111111",
              name: "Cashmere Coat",
              slug: "cashmere-coat",
              category: "Women",
              price: "499.50",
              salePrice: "399.00",
              saleEndsAt: new Date("2026-12-31T00:00:00.000Z"),
              imageUrl: "https://example.com/coat.jpg",
              mainImage: null,
              stock: 5,
              isFeatured: true,
              isNewArrival: false,
              createdAt,
            },
          ];
        },
        count: async () => 1,
      },
    };

    const result = await listProductsPrisma({
      search: "  coat ",
      category: "All",
      featured: true,
      inStock: true,
      limit: 500,
    });

    assert.equal(receivedFindManyArgs?.take, 100);
    assert.deepEqual(receivedFindManyArgs?.where, {
      OR: [
        { name: { contains: "coat", mode: "insensitive" } },
        { category: { contains: "coat", mode: "insensitive" } },
      ],
      isFeatured: true,
      stock: { gt: 0 },
    });

    assert.equal(result.count, 1);
    assert.deepEqual(result.products, [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Cashmere Coat",
        slug: "cashmere-coat",
        category: "Women",
        price: 499.5,
        sale_price: 399,
        sale_ends_at: "2026-12-31T00:00:00.000Z",
        image_url: "https://example.com/coat.jpg",
        main_image: null,
        stock: 5,
        is_featured: true,
        is_new_arrival: false,
        created_at: "2026-01-01T00:00:00.000Z",
      },
    ]);

    await listProductsPrisma({ category: "   ", limit: Number.NaN });
    assert.equal(receivedFindManyArgs?.take, undefined);
    assert.deepEqual(receivedFindManyArgs?.where, {});
  });

  test("getProductByIdPrisma skips query and returns null for non-UUID id", async () => {
    let called = false;
    globalWithPrisma.prisma = {
      product: {
        findUnique: async () => {
          called = true;
          return null;
        },
      },
    };

    const product = await getProductByIdPrisma("not-a-uuid");
    assert.equal(product, null);
    assert.equal(called, false);
  });

  test("getProductBySlugOrIdServer uses Prisma, orders images by sortOrder, and handles null storagePath", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    const now = new Date("2026-02-01T10:00:00.000Z");
    let receivedInclude: Record<string, unknown> | undefined;

    globalWithPrisma.prisma = {
      product: {
        findUnique: async ({
          where,
          include,
        }: {
          where: { slug?: string; id?: string };
          include?: Record<string, unknown>;
        }) => {
          receivedInclude = include;
          if (where.slug !== "silk-scarf") return null;
          return {
            id: "22222222-2222-4222-8222-222222222222",
            category: "Accessories",
            description: "Hand-rolled silk scarf",
            imageUrl: "https://example.com/scarf.jpg",
            isFeatured: true,
            isNewArrival: true,
            mainImage: "https://example.com/scarf-main.jpg",
            name: "Silk Scarf",
            price: "150.00",
            saleEndsAt: null,
            salePrice: null,
            slug: "silk-scarf",
            stock: 12,
            reserved: 2,
            stripeEnabled: true,
            createdAt: now,
            updatedAt: now,
            variants: [
              {
                id: "33333333-3333-4333-8333-333333333333",
                productId: "22222222-2222-4222-8222-222222222222",
                color: "Ivory",
                size: "One Size",
                priceAdjustment: "10.00",
                stock: 6,
                reserved: 1,
                createdAt: now,
              },
            ],
            images: [
              {
                id: "44444444-4444-4444-8444-444444444444",
                productId: "22222222-2222-4222-8222-222222222222",
                imageUrl: "https://example.com/scarf-main.jpg",
                storagePath: null,
                altText: "Silk scarf",
                isMain: true,
                sortOrder: 0,
                createdAt: now,
              },
            ],
          };
        },
      },
    };

    const product = await getProductBySlugOrIdServer("silk-scarf");
    assert.deepEqual(receivedInclude, {
      variants: { orderBy: { createdAt: "asc" } },
      images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    });
    assert.equal(product?.name, "Silk Scarf");
    assert.equal(product?.price, 150);
    assert.equal(product?.product_variants[0]?.price_adjustment, 10);
    assert.equal(product?.product_images[0]?.is_main, true);
    assert.equal(product?.product_images[0]?.storage_path, "");
    assert.equal(product?.product_images[0]?.position, 0);
  });
});

describe("Prisma review queries", () => {
  test("getProductReviewsServer and getReviewSummaryServer return empty for invalid UUID and clamp NaN pagination", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";

    const list = await getProductReviewsServer("invalid-id", {
      page: Number.NaN,
      pageSize: Number.NaN,
    });
    assert.deepEqual(list, { reviews: [], total: 0, page: 0, pageSize: 20 });

    const summary = await getReviewSummaryServer("invalid-id");
    assert.deepEqual(summary, {
      averageRating: 0,
      totalReviews: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
  });

  test("getReviewSummaryServer calculates average and distribution via Prisma", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    globalWithPrisma.prisma = {
      review: {
        findMany: async () => [{ rating: 5 }, { rating: 4 }, { rating: 5 }],
      },
    };

    const summary = await getReviewSummaryServer(
      "22222222-2222-4222-8222-222222222222",
    );
    assert.deepEqual(summary, {
      averageRating: 4.7,
      totalReviews: 3,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 },
    });
  });
});

describe("Prisma order, cart, and customer queries", () => {
  test("getCustomerOrdersPrisma and getCustomerOrderByIdPrisma map orders and guard UUIDs", async () => {
    const userId = "55555555-5555-4555-8555-555555555555";
    const orderId = "66666666-6666-4666-8666-666666666666";
    const now = new Date("2026-03-01T12:00:00.000Z");

    assert.deepEqual(await getCustomerOrdersPrisma("not-a-uuid"), []);
    await assert.rejects(
      () => getCustomerOrderByIdPrisma(userId, "not-a-uuid"),
      (err: unknown) => err instanceof OrderError && err.code === "NOT_FOUND",
    );

    globalWithPrisma.prisma = {
      order: {
        findMany: async () => [
          {
            id: orderId,
            orderNumber: "LUX-1001",
            status: "processing",
            totalAmount: "249.99",
            createdAt: now,
            userId,
          },
        ],
        findFirst: async ({
          where,
        }: {
          where: { id: string; userId: string };
        }) => {
          if (where.id !== orderId || where.userId !== userId) return null;
          return {
            id: orderId,
            orderNumber: "LUX-1001",
            userId,
            status: "processing",
            paymentStatus: "paid",
            paymentMethod: "stripe",
            subtotal: "220.00",
            discountAmount: null,
            discountCodeId: null,
            shippingCost: "29.99",
            taxAmount: "0.00",
            totalAmount: "249.99",
            shippingMethodId: null,
            shippingAddressLine1: "123 Fashion Ave",
            shippingAddressLine2: null,
            shippingCity: "Karachi",
            shippingState: "SD",
            shippingPostalCode: "75500",
            shippingCountry: "PK",
            trackingNumber: null,
            notes: null,
            createdAt: now,
            updatedAt: now,
            shippedAt: null,
            deliveredAt: null,
            items: [
              {
                id: "77777777-7777-4777-8777-777777777777",
                orderId,
                productId: "22222222-2222-4222-8222-222222222222",
                productName: "Silk Scarf",
                quantity: 2,
                price: "110.00",
                size: "M",
                color: "Ivory",
                createdAt: now,
              },
            ],
          };
        },
      },
    };

    const orders = await getCustomerOrdersPrisma(userId);
    assert.deepEqual(orders, [
      {
        id: orderId,
        orderNumber: "LUX-1001",
        status: "processing",
        totalAmount: 249.99,
        createdAt: "2026-03-01T12:00:00.000Z",
        userId,
      },
    ]);

    const details = await getCustomerOrderByIdPrisma(userId, orderId);
    assert.equal(details.totalAmount, 249.99);
    assert.equal(details.subtotal, 220);
    assert.equal(details.items[0]?.price, 110);
  });

  test("getCartSummaryPrisma calculates item count and subtotal with active sale and variant adjustments", async () => {
    const userId = "55555555-5555-4555-8555-555555555555";
    const now = new Date("2026-03-01T12:00:00.000Z");
    const future = new Date(Date.now() + 86_400_000);
    const past = new Date(Date.now() - 86_400_000);

    globalWithPrisma.prisma = {
      cartItem: {
        findMany: async () => [
          {
            id: "88888888-8888-4888-8888-888888888888",
            userId,
            productId: "22222222-2222-4222-8222-222222222222",
            variantId: "33333333-3333-4333-8333-333333333333",
            quantity: 2,
            createdAt: now,
            updatedAt: now,
            product: {
              id: "22222222-2222-4222-8222-222222222222",
              name: "Silk Scarf",
              price: "100.00",
              salePrice: "80.00",
              saleEndsAt: future,
              imageUrl: "https://example.com/scarf.jpg",
              stock: 10,
              category: "Accessories",
            },
            variant: {
              id: "33333333-3333-4333-8333-333333333333",
              productId: "22222222-2222-4222-8222-222222222222",
              size: "M",
              color: "Ivory",
              priceAdjustment: "5.50",
              stock: 5,
            },
          },
          {
            id: "99999999-9999-4999-8999-999999999999",
            userId,
            productId: "11111111-1111-4111-8111-111111111111",
            variantId: null,
            quantity: 1,
            createdAt: now,
            updatedAt: now,
            product: {
              id: "11111111-1111-4111-8111-111111111111",
              name: "Wool Coat",
              price: "200.00",
              salePrice: "150.00",
              saleEndsAt: past,
              imageUrl: null,
              stock: 3,
              category: "Women",
            },
            variant: null,
          },
        ],
      },
    };

    const summary = await getCartSummaryPrisma(userId);
    assert.equal(summary.itemCount, 3);
    assert.equal(summary.subtotal, 371);
  });

  test("getProfileByIdPrisma and getAddressesByUserIdPrisma map fields and wrap DB errors", async () => {
    const userId = "55555555-5555-4555-8555-555555555555";
    const now = new Date("2026-03-01T12:00:00.000Z");

    globalWithPrisma.prisma = {
      profile: {
        findUnique: async () => ({
          id: userId,
          email: "ada@example.com",
          fullName: "Ada Lovelace",
          phone: "+15550001111",
          addressLine1: "10 Downing",
          addressLine2: null,
          city: "London",
          state: "LDN",
          postalCode: "SW1A",
          country: "UK",
          lastKnownLat: null,
          lastKnownLng: null,
          skipOnboarding: false,
          lastEmailVerifiedAt: now,
          createdAt: now,
          updatedAt: now,
        }),
      },
      customerAddress: {
        findMany: async () => [
          {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            userId,
            fullName: "Ada Lovelace",
            phone: "+15550001111",
            addressLine1: "10 Downing",
            addressLine2: null,
            city: "London",
            state: "LDN",
            postalCode: "SW1A",
            country: "UK",
            addressType: "shipping",
            isDefault: true,
            createdAt: now,
            updatedAt: now,
          },
        ],
      },
    };

    const profile = await getProfileByIdPrisma(userId);
    assert.equal(profile?.full_name, "Ada Lovelace");
    assert.equal(profile?.last_email_verified_at, "2026-03-01T12:00:00.000Z");

    const addresses = await getAddressesByUserIdPrisma(userId);
    assert.equal(addresses.length, 1);
    assert.equal(addresses[0]?.is_default, true);

    globalWithPrisma.prisma = {
      profile: {
        findUnique: async () => {
          throw new Error("connection lost");
        },
      },
      customerAddress: {
        findMany: async () => {
          throw new Error("connection lost");
        },
      },
    };

    await assert.rejects(
      () => getProfileByIdPrisma(userId),
      (err: unknown) =>
        err instanceof CustomerDataError && err.code === "database",
    );
    await assert.rejects(
      () => getAddressesByUserIdPrisma(userId),
      (err: unknown) =>
        err instanceof CustomerDataError && err.code === "database",
    );
  });
});

describe("Next.js App Router API routes with Prisma", () => {
  test("/api/health reports not_configured, connected, and error states", async () => {
    const unconfiguredRes = await getHealth();
    assert.equal(unconfiguredRes.status, 200);
    assert.deepEqual(await unconfiguredRes.json(), {
      ok: true,
      prismaConfigured: false,
      database: "not_configured",
    });

    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    globalWithPrisma.prisma = {
      $queryRaw: async () => [{ "?column?": 1 }],
    };
    const okRes = await getHealth();
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), {
      ok: true,
      prismaConfigured: true,
      database: "connected",
    });

    globalWithPrisma.prisma = {
      $queryRaw: async () => {
        throw new Error("connection refused");
      },
    };
    const errRes = await getHealth();
    assert.equal(errRes.status, 503);
    assert.deepEqual(await errRes.json(), {
      ok: false,
      prismaConfigured: true,
      database: "error",
    });
  });

  test("/api/products validates limit and serves Prisma query results", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    globalWithPrisma.prisma = {
      product: {
        findMany: async () => [],
        count: async () => 0,
      },
    };

    const badReq = new NextRequest(
      "http://localhost:5000/api/products?limit=0",
    );
    const badRes = await getProducts(badReq);
    assert.equal(badRes.status, 400);

    const goodReq = new NextRequest(
      "http://localhost:5000/api/products?featured=true&limit=6",
    );
    const goodRes = await getProducts(goodReq);
    assert.equal(goodRes.status, 200);
    assert.deepEqual(await goodRes.json(), { products: [], count: 0 });
  });

  test("/api/products/[slug] validates slug and returns 404 when missing", async () => {
    process.env.POSTGRES_PRISMA_URL =
      "postgresql://user:pass@localhost:5432/db";
    globalWithPrisma.prisma = {
      product: {
        findUnique: async () => null,
      },
    };

    const emptyRes = await getProductBySlugRoute(
      new Request("http://localhost:5000/api/products/%20%20"),
      { params: Promise.resolve({ slug: "   " }) },
    );
    assert.equal(emptyRes.status, 400);

    const res = await getProductBySlugRoute(
      new Request("http://localhost:5000/api/products/missing"),
      { params: Promise.resolve({ slug: "missing" }) },
    );
    assert.equal(res.status, 404);
  });
});
