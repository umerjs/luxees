import { NextResponse } from "next/server";
import { withCache } from "../../../../../lib/cache/redis";
import { getProductBySlugOrIdServer } from "../../../../../lib/products/queries";
import {
  buildRateLimitHeaders,
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../../lib/rate-limit/limiter";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const rate = await checkApiRateLimit(
    request,
    "api:product-detail",
    RATE_LIMIT_TIERS.PUBLIC_READ,
  );
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }
  const rateHeaders = buildRateLimitHeaders(rate);

  const { slug } = await context.params;
  const trimmedSlug = slug?.trim();
  if (!trimmedSlug) {
    return NextResponse.json(
      { error: "Product identifier is required." },
      { status: 400, headers: rateHeaders },
    );
  }

  try {
    let cacheSource: "l1" | "l2" | "origin" = "origin";
    let cacheShard = 0;
    let foundProduct: Awaited<ReturnType<typeof getProductBySlugOrIdServer>> =
      null;

    // Avoid caching misses so newly published items appear immediately.
    const cached = await withCache(
      trimmedSlug.toLowerCase(),
      async () => {
        const result = await getProductBySlugOrIdServer(trimmedSlug);
        if (!result) {
          throw new Error("__PRODUCT_NOT_FOUND__");
        }
        return result;
      },
      {
        namespace: "products:detail",
        shardKey: trimmedSlug.toLowerCase(),
        ttlSeconds: 120,
        l1TtlSeconds: 30,
        tags: ["products", `product:${trimmedSlug.toLowerCase()}`],
      },
    ).catch((err: unknown) => {
      if (err instanceof Error && err.message === "__PRODUCT_NOT_FOUND__") {
        return null;
      }
      throw err;
    });

    if (!cached) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404, headers: rateHeaders },
      );
    }

    foundProduct = cached.data;
    cacheSource = cached.source;
    cacheShard = cached.shardIndex;

    return NextResponse.json(
      { product: foundProduct },
      {
        headers: {
          ...rateHeaders,
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
          "X-Cache": cacheSource.toUpperCase(),
          "X-Cache-Shard": String(cacheShard),
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to load product." },
      { status: 500, headers: rateHeaders },
    );
  }
}
