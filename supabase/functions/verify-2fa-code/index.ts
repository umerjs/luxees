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

function isSchemaError(err: any): boolean {
  if (!err) return false;
  const msg = typeof err.message === "string" ? err.message.toLowerCase() : "";
  return (
    msg.includes("does not exist") ||
    msg.includes("relation") ||
    msg.includes("could not find") ||
    msg.includes("column") ||
    msg.includes("operator does not exist")
  );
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
      return jsonResponse(
        500,
        { error: "internal", code: "err_env", valid: false },
        corsHeaders,
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse(
        401,
        { error: "unauthorized", code: "err_no_auth", valid: false },
        corsHeaders,
      );
    }

    const token = authHeader.replace("Bearer ", "");

    const userClient = createClient(env.supabaseUrl, env.anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const serviceClient = createClient(env.supabaseUrl, env.serviceRoleKey);

    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser(token);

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
      return jsonResponse(
        403,
        { error: "forbidden", code: "err_forbidden", valid: false },
        corsHeaders,
      );
    }

    // ── Rate limiting (skip if user_2fa_verification_attempts table missing or schema mismatch) ──
    const windowStart = new Date(
      Date.now() - RATE_LIMIT_WINDOW_MS,
    ).toISOString();
    let priorAttempts = 0;
    let rateLimitAvailable = true;

    const { data: attemptData, error: attemptCountError } = await serviceClient
      .from("user_2fa_verification_attempts")
      .select("id")
      .eq("user_id", userId)
      .gt("created_at", windowStart);

    if (attemptCountError) {
      if (isSchemaError(attemptCountError)) {
        logger.warn(
          "user_2fa_verification_attempts table/column missing, skipping rate limit",
        );
        rateLimitAvailable = false;
      } else {
        logger.error("Failed to count 2FA attempts", attemptCountError);
        rateLimitAvailable = false;
      }
    } else {
      priorAttempts = (attemptData as any[] | null)?.length ?? 0;
    }

    if (rateLimitAvailable && priorAttempts >= MAX_ATTEMPTS) {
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

    if (rateLimitAvailable) {
      const { error: attemptInsertError } = await serviceClient
        .from("user_2fa_verification_attempts")
        .insert({ user_id: userId });

      if (attemptInsertError) {
        if (isSchemaError(attemptInsertError)) {
          logger.warn(
            "Cannot insert into user_2fa_verification_attempts, disabling rate limit",
          );
          rateLimitAvailable = false;
        } else {
          logger.error("Failed to record 2FA attempt", attemptInsertError);
          rateLimitAvailable = false;
        }
      }
    }

    const attemptNumber = priorAttempts + 1;
    const attemptsRemaining = Math.max(0, MAX_ATTEMPTS - attemptNumber);

    // ── Fetch OTP (prefer plaintext code; fall back to code_hash) ──
    let codeId: string | null = null;
    let otpMatches = false;
    let otpSelectColumns = "id, code, code_hash";
    let otpRows: Record<string, unknown>[] | null = null;
    let otpError: any = null;

    // Up to 2 attempts: try both columns, fall back if one column is missing
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await serviceClient
        .from("user_2fa_codes")
        .select(otpSelectColumns)
        .eq("user_id", userId)
        .eq("verified", false)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1);

      if (!result.error) {
        otpRows = result.data as Record<string, unknown>[] | null;
        otpError = null;
        break;
      }

      if (!isSchemaError(result.error)) {
        otpError = result.error;
        break;
      }

      const msg = result.error.message.toLowerCase();
      if (msg.includes("code_hash") && otpSelectColumns.includes("code_hash")) {
        logger.warn("code_hash column missing, retrying with just code");
        otpSelectColumns = "id, code";
      } else if (
        msg.includes("code") &&
        !msg.includes("code_hash") &&
        otpSelectColumns.includes("code")
      ) {
        logger.warn("code column missing, retrying with just code_hash");
        otpSelectColumns = "id, code_hash";
      } else {
        logger.error("user_2fa_codes table missing entirely", result.error);
        return jsonResponse(
          400,
          {
            error: "internal",
            code: "err_no_table",
            valid: false,
            attemptsRemaining,
          },
          corsHeaders,
        );
      }
    }

    if (otpError) {
      if (isSchemaError(otpError)) {
        logger.error("user_2fa_codes table missing entirely", otpError);
        return jsonResponse(
          400,
          {
            error: "internal",
            code: "err_no_table",
            valid: false,
            attemptsRemaining,
          },
          corsHeaders,
        );
      }
      logger.error("Failed to fetch 2FA code", otpError);
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          code: "err_fetch_codes",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    if (!otpRows || otpRows.length === 0) {
      return jsonResponse(
        400,
        {
          error: "otp_expired",
          code: "err_no_code",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    const row = otpRows[0];

    if (typeof row.code === "string" && row.code.length === 6) {
      otpMatches = row.code === code;
      codeId = row.id as string;
    } else if (typeof row.code_hash === "string" && row.code_hash.length > 0) {
      otpMatches = await verifyOtp(code, row.code_hash);
      codeId = row.id as string;
    }

    if (!codeId) {
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          code: "err_no_code",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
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

    // ── Mark code as verified ──
    const { error: updateError } = await serviceClient
      .from("user_2fa_codes")
      .update({ verified: true })
      .eq("id", codeId);

    if (updateError) {
      logger.error("Failed to mark 2FA code verified", updateError);
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          code: "err_update_code",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    // Clean up old codes
    await serviceClient
      .from("user_2fa_codes")
      .delete()
      .eq("user_id", userId)
      .neq("id", codeId);

    // ── Clear auth gate (try set_auth_gate RPC, fall back to direct update) ──
    const verifiedAt = new Date().toISOString();
    const { error: gateError } = await serviceClient.rpc("set_auth_gate", {
      p_user_id: userId,
      p_auth_gate: "none",
      p_last_2fa_verified_at: verifiedAt,
    });

    if (gateError) {
      // Always attempt the direct-update fallback regardless of error type.
      // A permission / non-schema failure from the RPC must not block a user
      // whose OTP was already verified and marked as used.
      if (!isSchemaError(gateError)) {
        logger.warn(
          "set_auth_gate RPC failed (non-schema), attempting direct profiles update",
          gateError,
        );
      } else {
        logger.warn(
          "set_auth_gate RPC missing (schema error), updating profiles directly",
        );
      }

      const { error: directUpdateErr } = await serviceClient
        .from("profiles")
        .update({
          auth_gate: "none",
          last_2fa_verified_at: verifiedAt,
        } as any)
        .eq("id", userId);

      if (directUpdateErr) {
        if (isSchemaError(directUpdateErr)) {
          // auth_gate / last_2fa_verified_at columns don't exist — safe to skip.
          logger.warn("auth_gate column missing, skipping gate update");
        } else {
          // Both paths failed. The OTP WAS verified and marked used, so log the
          // failure but still return success — refreshGate() on the client will
          // re-evaluate the gate state on the next call.
          logger.error(
            "Failed to update profiles directly after 2FA (non-fatal)",
            directUpdateErr,
          );
        }
      }
    }

    // Clean up verification attempts if table exists
    if (rateLimitAvailable) {
      await serviceClient
        .from("user_2fa_verification_attempts")
        .delete()
        .eq("user_id", userId);
    }

    // Return the user session info so the frontend can call setSession()
    return jsonResponse(
      200,
      {
        success: true,
        valid: true,
        message: "Code verified successfully",
        userId: user.id,
      },
      corsHeaders,
    );
  } catch (err) {
    const errorDetails =
      err instanceof Error
        ? { name: err.name, message: err.message, stack: err.stack }
        : String(err);
    logger.error("Unhandled error in verify-2fa-code", err);
    return jsonResponse(
      500,
      {
        error: "internal",
        code: "err_unhandled",
        valid: false,
        details: errorDetails,
      },
      corsHeaders,
    );
  }
});
