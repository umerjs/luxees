import { NextRequest, NextResponse } from "next/server";
import { getCacheStats } from "../../../../lib/cache/redis";
import {
  checkPrismaHealth,
  getPrismaMetrics,
  isPrismaConfigured,
  prisma,
} from "../../../../lib/prisma";
import {
  buildRateLimitHeaders,
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../lib/rate-limit/limiter";

export const dynamic = "force-dynamic";

export async function GET(request?: NextRequest) {
  let rateLimitHeaders: Record<string, string> = {};
  if (request) {
    const rate = await checkApiRateLimit(
      request,
      "api:health",
      RATE_LIMIT_TIERS.PUBLIC_READ,
    );
    if (!rate.allowed) {
      return rateLimitExceededResponse(rate);
    }
    rateLimitHeaders = buildRateLimitHeaders(rate);
  }

  const wantsDetails = request?.nextUrl?.searchParams.get("details") === "true";

  if (!wantsDetails) {
    if (!isPrismaConfigured()) {
      return NextResponse.json(
        {
          ok: true,
          prismaConfigured: false,
          database: "not_configured",
        },
        { headers: rateLimitHeaders },
      );
    }

    try {
      await prisma.$queryRaw`SELECT 1`;
      return NextResponse.json(
        {
          ok: true,
          prismaConfigured: true,
          database: "connected",
        },
        { headers: rateLimitHeaders },
      );
    } catch {
      return NextResponse.json(
        {
          ok: false,
          prismaConfigured: true,
          database: "error",
        },
        { status: 503, headers: rateLimitHeaders },
      );
    }
  }

  const db = await checkPrismaHealth();
  return NextResponse.json(
    {
      ok: db.status !== "error",
      prismaConfigured: db.configured,
      database: db.status,
      prisma: {
        latencyMs: db.latencyMs ?? null,
        readReplicas: db.readReplicas,
        shards: db.shards,
        metrics: getPrismaMetrics(),
      },
      cache: getCacheStats(),
    },
    { status: db.status === "error" ? 503 : 200, headers: rateLimitHeaders },
  );
}
