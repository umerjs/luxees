import { NextRequest, NextResponse } from "next/server";
import { withCache } from "../../../../lib/cache/redis";
import {
  buildRateLimitHeaders,
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../lib/rate-limit/limiter";
import { getStorefrontConfigServer } from "../../../../lib/storefront/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rate = await checkApiRateLimit(
    request,
    "api:storefront",
    RATE_LIMIT_TIERS.PUBLIC_READ,
  );
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }
  const rateHeaders = buildRateLimitHeaders(rate);

  try {
    const cached = await withCache(
      "storefront:config",
      () => getStorefrontConfigServer(),
      {
        namespace: "storefront",
        shardKey: "config",
        ttlSeconds: 120,
        l1TtlSeconds: 30,
        tags: ["storefront", "categories", "settings"],
      },
    );

    return NextResponse.json(cached.data, {
      headers: {
        ...rateHeaders,
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
        "X-Cache": cached.source.toUpperCase(),
        "X-Cache-Shard": String(cached.shardIndex),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load storefront configuration." },
      { status: 500, headers: rateHeaders },
    );
  }
}
