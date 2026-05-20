import { serve } from "std/http/server.ts";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { Redis } from "@upstash/redis";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
} from "../_shared/rateLimit.ts";
import { userIdSchema } from "../_shared/schemas.ts";

const logger = createLogger("verify-2fa-code");

// Security: Much stricter rate limiting for 2FA verification to prevent brute force
// 5 attempts per 15 minutes per user/IP combination
const TWO_FA_VERIFY_LIMIT = { requests: 5, windowSeconds: 900 }; // 5 per 15 minutes

const VerifyCodeSchema = z.object({
  userId: userIdSchema,
  code: z
    .string()
    .length(6, { message: "Code must be 6 digits" })
    .regex(/^\d+$/, { message: "Code must contain only digits" }),
});

// Security: CRIT-001 fix — Redis-backed persistent lockout.
// The previous in-memory Map was cleared on every cold start, allowing
// unlimited brute-force attempts. Redis makes lockout survive restarts.
function getRedis(): Redis | null {
  const url = Deno.env.get("UPSTASH_REDIS_REST_URL");
  const token = Deno.env.get("UPSTASH_REDIS_REST_TOKEN");
  if (!url || !token) return null;
  return new Redis({ url, token });
}

async function getLockoutState(
  redis: Redis | null,
  userId: string,
): Promise<{ count: number; lockedUntil: number } | null> {
  if (!redis) return null;
  try {
    const raw = await redis.get<string>(`2fa:lockout:${userId}`);
    if (!raw) return null;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
}

async function setLockoutState(
  redis: Redis | null,
  userId: string,
  state: { count: number; lockedUntil: number },
) {
  if (!redis) return;
  try {
    // TTL: keep for 31 minutes (30min lockout + 1min buffer)
    await redis.set(`2fa:lockout:${userId}`, JSON.stringify(state), {
      ex: 1860,
    });
  } catch {
    // Non-fatal — Redis rate limiter provides a secondary layer
  }
}

async function clearLockoutState(redis: Redis | null, userId: string) {
  if (!redis) return;
  try {
    await redis.del(`2fa:lockout:${userId}`);
  } catch {
    // Non-fatal
  }
}

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Security: Check for authorization header first
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({
          error: "Unauthorized",
          valid: false,
          code: "NO_AUTH",
        }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Validate user token first to get userId for rate limiting
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: {
          headers: { Authorization: authHeader },
        },
      },
    );

    const token = authHeader.replace("Bearer ", "");
    let authUserId: string;

    try {
      const { data: userData, error: userError } =
        await supabaseClient.auth.getUser(token);

      if (userError) {
        logger.warn("User verification failed", { error: userError.message });

        if (
          userError.message.includes("expired") ||
          userError.message.includes("invalid") ||
          userError.message.includes("JWT")
        ) {
          return new Response(
            JSON.stringify({
              error: "Session expired. Please sign in again.",
              valid: false,
              code: "SESSION_EXPIRED",
            }),
            {
              status: 401,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            },
          );
        }

        return new Response(
          JSON.stringify({ error: "Unauthorized", valid: false }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      if (!userData?.user) {
        return new Response(
          JSON.stringify({ error: "Unauthorized", valid: false }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      authUserId = userData.user.id;
    } catch (authError: any) {
      logger.error("Auth error", authError);
      return new Response(
        JSON.stringify({ error: "Authentication failed", valid: false }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Security: Check persistent Redis-backed lockout for this user
    const redis = getRedis();
    const userLockout = await getLockoutState(redis, authUserId);

    if (userLockout) {
      if (userLockout.lockedUntil && Date.now() < userLockout.lockedUntil) {
        const remainingSeconds = Math.ceil(
          (userLockout.lockedUntil - Date.now()) / 1000,
        );
        logger.warn("User is temporarily locked out (persistent Redis-backed)", {
          userId: authUserId,
          remainingSeconds,
        });
        return new Response(
          JSON.stringify({
            error: "Too many failed attempts. Please try again later.",
            valid: false,
            retryAfter: remainingSeconds,
          }),
          {
            status: 429,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
              "Retry-After": String(remainingSeconds),
            },
          },
        );
      }
      // Lockout has expired — clear it
      if (userLockout.lockedUntil && Date.now() >= userLockout.lockedUntil) {
        await clearLockoutState(redis, authUserId);
      }
    }

    // Security: Apply strict rate limiting for 2FA verification
    const rateLimitResult = await checkCombinedRateLimit(
      req,
      "verify-2fa-code",
      TWO_FA_VERIFY_LIMIT,
    );
    if (!rateLimitResult.allowed) {
      logger.warn("Rate limit exceeded for verify-2fa-code");
      return rateLimitExceededResponse(rateLimitResult, corsHeaders);
    }

    // Service role client for database operations
    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json();
    const validationResult = VerifyCodeSchema.safeParse(body);

    if (!validationResult.success) {
      return new Response(
        JSON.stringify({
          error: "Invalid request data",
          details: validationResult.error.issues,
          valid: false,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const { userId, code } = validationResult.data;

    // Verify the authenticated user matches the userId
    if (authUserId !== userId) {
      return new Response(
        JSON.stringify({
          error: "Unauthorized: Cannot verify code for another user",
          valid: false,
        }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    logger.info("Verifying 2FA code", { userId });

    // Find the most recent valid code for this user
    const { data: codeData, error: fetchError } = await supabaseService
      .from("user_2fa_codes")
      .select("*")
      .eq("user_id", userId)
      .eq("code", code)
      .eq("verified", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (fetchError || !codeData) {
      // Security: Track failed attempt in persistent Redis store
      const current = (await getLockoutState(redis, authUserId)) || {
        count: 0,
        lockedUntil: 0,
      };
      current.count++;

      if (current.count >= 5) {
        // Lock account for 30 minutes in Redis
        current.lockedUntil = Date.now() + 30 * 60 * 1000;
        await setLockoutState(redis, authUserId, current);

        // Also record in DB for audit trail
        try {
          await supabaseService.from("failed_login_attempts").insert({
            identifier: authUserId,
            identifier_type: "email",
            ip_address:
              req.headers.get("cf-connecting-ip") ||
              req.headers.get("x-forwarded-for") ||
              null,
            user_agent: req.headers.get("user-agent") || null,
            was_successful: false,
          });
        } catch {
          // Non-fatal — DB insert is for audit only
        }

        logger.warn("User locked out due to failed 2FA attempts (persistent)", {
          userId: authUserId,
        });
      } else {
        await setLockoutState(redis, authUserId, current);
      }

      logger.warn("Invalid or expired 2FA code attempt", {
        userId,
        authUserId,
        attemptCount: current.count,
      });

      return new Response(
        JSON.stringify({
          error: "Invalid or expired verification code",
          valid: false,
          attemptsRemaining: Math.max(0, 5 - current.count),
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    // Mark the code as verified
    const { error: updateError } = await supabaseService
      .from("user_2fa_codes")
      .update({ verified: true })
      .eq("id", codeData.id);

    if (updateError) {
      logger.error("Failed to mark code as verified", updateError, { userId });
      throw updateError;
    }

    // Delete all other codes for this user
    await supabaseService
      .from("user_2fa_codes")
      .delete()
      .eq("user_id", userId)
      .neq("id", codeData.id);

    // Security: Clear persistent lockout on successful verification
    await clearLockoutState(redis, authUserId);

    logger.info("2FA code verified successfully", { userId });

    return new Response(
      JSON.stringify({
        success: true,
        valid: true,
        message: "Code verified successfully",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error: any) {
    logger.error("Unhandled error in verify-2fa-code", error);
    return new Response(
      JSON.stringify({
        error: "Failed to verify code",
        valid: false,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    );
  }
});
