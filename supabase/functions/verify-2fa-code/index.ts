import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { userIdSchema } from "../_shared/schemas.ts";
import { verifyOtp } from "../_shared/otp.ts";

const logger = createLogger("verify-2fa-code");

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const VerifyCodeSchema = z.object({
  userId: userIdSchema,
  code: z
    .string()
    .length(6, { message: "Code must be 6 digits" })
    .regex(/^\d+$/, { message: "Code must contain only digits" }),
});

interface SupabaseEnv {
  supabaseUrl: string;
  anonKey: string;
  serviceRoleKey: string;
}

function readSupabaseEnv(): SupabaseEnv | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return null;
  }
  return { supabaseUrl, anonKey, serviceRoleKey };
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const env = readSupabaseEnv();
    if (!env) {
      logger.error("Missing required environment variables");
      return jsonResponse(500, { error: "internal", code: "err_env", valid: false }, corsHeaders);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse(
        401,
        { error: "unauthorized", code: "err_no_auth", valid: false },
        corsHeaders,
      );
    }

    const userClient = createClient(env.supabaseUrl, env.anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const serviceClient = createClient(
      env.supabaseUrl,
      env.serviceRoleKey,
    );

    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();

    if (userErr || !user) {
      const isExpired =
        userErr?.message.toLowerCase().includes("expired") ||
        userErr?.message.toLowerCase().includes("jwt");
      return jsonResponse(
        401,
        {
          error: isExpired ? "session_expired" : "unauthorized",
          code: isExpired ? "err_session_expired" : "err_get_user",
          valid: false,
        },
        corsHeaders,
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        400,
        { error: "invalid_body", code: "err_body", valid: false },
        corsHeaders,
      );
    }

    const validationResult = VerifyCodeSchema.safeParse(body);
    if (!validationResult.success) {
      return jsonResponse(
        400,
        {
          error: "invalid_request",
          code: "err_validation",
          details: validationResult.error.issues,
          valid: false,
        },
        corsHeaders,
      );
    }

    const { userId, code } = validationResult.data;

    if (user.id !== userId) {
      return jsonResponse(403, { error: "forbidden", code: "err_forbidden", valid: false }, corsHeaders);
    }

    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();

    let priorAttempts = 0;
    try {
      const { data: attemptData, error: attemptCountError } =
        await serviceClient
          .from("user_2fa_verification_attempts")
          .select("id")
          .eq("user_id", userId)
          .gt("created_at", windowStart);

      if (attemptCountError) {
        logger.error("Failed to count 2FA attempts", attemptCountError);
        return jsonResponse(500, { error: "internal", code: "err_count_attempts", valid: false }, corsHeaders);
      }
      priorAttempts = (attemptData as any[] | null)?.length ?? 0;
    } catch (countCatchErr) {
      logger.error("Exception counting 2FA attempts", countCatchErr);
      return jsonResponse(500, { error: "internal", code: "err_count_exception", valid: false }, corsHeaders);
    }

    if (priorAttempts >= MAX_ATTEMPTS) {
      return jsonResponse(
        429,
        {
          error: "too_many_attempts",
          code: "err_rate_limit",
          valid: false,
        },
        corsHeaders,
      );
    }

    const { error: attemptInsertError } = await serviceClient
      .from("user_2fa_verification_attempts")
      .insert({ user_id: userId });

    if (attemptInsertError) {
      logger.error("Failed to record 2FA attempt", attemptInsertError);
      return jsonResponse(500, { error: "internal", code: "err_insert_attempt", valid: false }, corsHeaders);
    }

    const attemptNumber = priorAttempts + 1;
    const attemptsRemaining = Math.max(0, MAX_ATTEMPTS - attemptNumber);

    const { data: codeRows, error: fetchError } = await serviceClient
      .from("user_2fa_codes")
      .select("id, code_hash")
      .eq("user_id", userId)
      .eq("verified", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    const codeData = codeRows?.[0];

    if (fetchError || !codeData?.code_hash) {
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          code: fetchError ? "err_fetch_codes" : "err_no_code",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    let otpMatches = false;
    try {
      otpMatches = await verifyOtp(code, codeData.code_hash);
    } catch (verifyErr) {
      logger.error("Exception in verifyOtp", verifyErr);
      return jsonResponse(500, { error: "internal", code: "err_verify_otp", valid: false }, corsHeaders);
    }

    if (!otpMatches) {
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          code: "err_otp_mismatch",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    const { error: updateError } = await serviceClient
      .from("user_2fa_codes")
      .update({ verified: true })
      .eq("id", codeData.id);

    if (updateError) {
      logger.error("Failed to mark 2FA code verified", updateError);
      return jsonResponse(500, { error: "internal", code: "err_update_code", valid: false }, corsHeaders);
    }

    await serviceClient
      .from("user_2fa_codes")
      .delete()
      .eq("user_id", userId)
      .neq("id", codeData.id);

    const verifiedAt = new Date().toISOString();
    const { error: gateError } = await serviceClient.rpc("set_auth_gate", {
      p_user_id: userId,
      p_auth_gate: "none",
      p_last_2fa_verified_at: verifiedAt,
    });

    if (gateError) {
      logger.error("Failed to clear auth_gate after 2FA", gateError);
      return jsonResponse(500, { error: "internal", code: "err_set_gate", valid: false }, corsHeaders);
    }

    await serviceClient
      .from("user_2fa_verification_attempts")
      .delete()
      .eq("user_id", userId);

    return jsonResponse(
      200,
      { success: true, valid: true, message: "Code verified successfully" },
      corsHeaders,
    );
  } catch (err) {
    logger.error("Unhandled error in verify-2fa-code", err);
    return jsonResponse(500, { error: "internal", code: "err_unhandled", valid: false }, corsHeaders);
  }
});
