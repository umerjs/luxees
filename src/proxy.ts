import { NextRequest, NextResponse } from "next/server";
import {
  buildRateLimitHeaders,
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../lib/rate-limit/limiter";
import { getShardIndex } from "../lib/sharding/consistentHash";

export async function proxy(request: NextRequest) {
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(request.method);
  const tier = isMutation
    ? RATE_LIMIT_TIERS.PUBLIC_STRICT
    : RATE_LIMIT_TIERS.PUBLIC_READ;

  const rate = await checkApiRateLimit(
    request,
    `proxy:${request.nextUrl.pathname}`,
    tier,
  );

  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }

  const shardKey =
    request.headers.get("x-shard-key") ??
    request.nextUrl.searchParams.get("category") ??
    request.nextUrl.pathname;

  const response = NextResponse.next();
  const rateHeaders = buildRateLimitHeaders(rate);
  for (const [k, v] of Object.entries(rateHeaders)) {
    response.headers.set(k, v);
  }
  response.headers.set("X-Request-Shard", String(getShardIndex(shardKey, 8)));
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
