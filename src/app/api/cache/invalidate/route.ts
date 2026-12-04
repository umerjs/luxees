import { NextRequest, NextResponse } from "next/server";
import {
  invalidateCacheKey,
  invalidateCacheTags,
} from "../../../../../lib/cache/redis";
import {
  buildRateLimitHeaders,
  checkApiRateLimit,
  RATE_LIMIT_TIERS,
  rateLimitExceededResponse,
} from "../../../../../lib/rate-limit/limiter";
import { createClient as createServerClient } from "../../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const secret = process.env.CACHE_INVALIDATION_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (secret && authHeader === `Bearer ${secret}`) {
    return true;
  }

  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;

    const { data: role } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("active", true)
      .in("role", ["admin", "product_manager"])
      .limit(1)
      .maybeSingle();

    return Boolean(role);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const rate = await checkApiRateLimit(
    request,
    "api:cache-invalidate",
    RATE_LIMIT_TIERS.ADMIN,
  );
  if (!rate.allowed) {
    return rateLimitExceededResponse(rate);
  }
  const rateHeaders = buildRateLimitHeaders(rate);

  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { error: "Unauthorized cache invalidation request." },
      { status: 401, headers: rateHeaders },
    );
  }

  let body: {
    tags?: string[];
    keys?: Array<{ key: string; namespace?: string; shardKey?: string }>;
  };
  try {
    body = (await request.json()) ?? {};
  } catch {
    body = {};
  }

  const tags =
    Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : ["products"];
  const invalidatedTagsCount = await invalidateCacheTags(tags);

  if (Array.isArray(body.keys)) {
    await Promise.all(
      body.keys.map((entry) =>
        invalidateCacheKey(entry.key, {
          namespace: entry.namespace,
          shardKey: entry.shardKey,
        }),
      ),
    );
  }

  return NextResponse.json(
    {
      ok: true,
      tags,
      invalidatedEntries: invalidatedTagsCount,
    },
    { headers: rateHeaders },
  );
}
