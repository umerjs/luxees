import { NextRequest, NextResponse } from "next/server";
import { withCache } from "../../../../lib/cache/redis";
import { listProductsServer } from "../../../../lib/products/queries";
import type { ProductListFilters } from "../../../../lib/products/types";
import {
  buildRateLimitHeaders,
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../lib/rate-limit/limiter";

export const dynamic = "force-dynamic";

function parseOptionalBoolean(value: string | null): boolean | undefined {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

function buildProductsCacheKey(filters: ProductListFilters): string {
  return JSON.stringify({
    search: filters.search?.trim().toLowerCase() ?? null,
    category: filters.category?.trim() ?? null,
    featured: filters.featured ?? null,
    newArrivals: filters.newArrivals ?? null,
    inStock: filters.inStock ?? null,
    limit: filters.limit ?? null,
  });
}

export async function GET(request: NextRequest) {
  const rate = await checkApiRateLimit(
    request,
    "api:products",
    RATE_LIMIT_TIERS.PUBLIC_READ,
  );
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }
  const rateHeaders = buildRateLimitHeaders(rate);

  const { searchParams } = request.nextUrl;
  const rawLimit = searchParams.get("limit");

  let limit: number | undefined;
  if (rawLimit !== null) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return NextResponse.json(
        { error: "Invalid limit query parameter." },
        { status: 400, headers: rateHeaders },
      );
    }
    limit = Math.min(parsed, 100);
  }

  const filters: ProductListFilters = {
    search: searchParams.get("search") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    featured: parseOptionalBoolean(searchParams.get("featured")),
    newArrivals: parseOptionalBoolean(searchParams.get("newArrivals")),
    inStock: parseOptionalBoolean(searchParams.get("inStock")),
    limit,
  };

  try {
    const categoryTag = filters.category?.trim()
      ? `products:category:${filters.category.trim().toLowerCase()}`
      : "products:all";

    const cached = await withCache(
      buildProductsCacheKey(filters),
      () => listProductsServer(filters),
      {
        namespace: "products:list",
        shardKey: filters.category?.trim() || "all",
        ttlSeconds: 60,
        l1TtlSeconds: 20,
        tags: ["products", categoryTag],
      },
    );

    return NextResponse.json(cached.data, {
      headers: {
        ...rateHeaders,
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        "X-Cache": cached.source.toUpperCase(),
        "X-Cache-Shard": String(cached.shardIndex),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load products." },
      { status: 500, headers: rateHeaders },
    );
  }
}
