import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { verifyOtp } from "../_shared/otp.ts";

const logger = createLogger("verify-email-code");

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const VerifyEmailSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .max(255)
    .transform((v: string) => v.trim().toLowerCase()),
  code: z
    .string()
    .length(6, { error: "Code must be 6 digits" })
    .regex(/^\d+$/, { error: "Code must contain only digits" }),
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
      return jsonResponse(
        500,
        { error: "internal", valid: false },
        corsHeaders,
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const userClient = createClient(env.supabaseUrl, env.anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      await userClient.auth.getUser();
    }

    const serviceClient = createClient(env.supabaseUrl, env.serviceRoleKey);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(
        400,
        { error: "invalid_body", valid: false },
        corsHeaders,
      );
    }

    const validationResult = VerifyEmailSchema.safeParse(body);
    if (!validationResult.success) {
      return jsonResponse(
        400,
        {
          error: "invalid_request",
          details: validationResult.error.issues,
          valid: false,
        },
        corsHeaders,
      );
    }

    const { email, code } = validationResult.data;

    const { data: profileData } = await serviceClient
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    const windowStart = new Date(
      Date.now() - RATE_LIMIT_WINDOW_MS,
    ).toISOString();

    const { count: attemptCount, error: attemptCountError } =
      await serviceClient
        .from("email_verification_attempts")
        .select("*", { count: "exact", head: true })
        .eq("email", email)
        .gt("created_at", windowStart);

    if (attemptCountError) {
      logger.error("Failed to count verification attempts", attemptCountError);
      return jsonResponse(
        500,
        { error: "internal", valid: false },
        corsHeaders,
      );
    }

    const priorAttempts = attemptCount ?? 0;

    if (priorAttempts >= MAX_ATTEMPTS) {
      return jsonResponse(
        429,
        {
          error: "too_many_attempts",
          code: "too_many_attempts",
          valid: false,
        },
        corsHeaders,
      );
    }

    const { error: attemptInsertError } = await serviceClient
      .from("email_verification_attempts")
      .insert({
        user_id: profileData?.id ?? null,
        email,
      });

    if (attemptInsertError) {
      logger.error("Failed to record verification attempt", attemptInsertError);
      return jsonResponse(
        500,
        { error: "internal", valid: false },
        corsHeaders,
      );
    }

    const attemptNumber = priorAttempts + 1;
    const attemptsRemaining = Math.max(0, MAX_ATTEMPTS - attemptNumber);

    const { data: codeRows, error: fetchError } = await serviceClient
      .from("email_verification_codes")
      .select("id, code")
      .eq("email", email)
      .eq("verified", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    const codeData = codeRows?.[0];

    if (fetchError || !codeData) {
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    const otpMatches = await verifyOtp(code, codeData.code);

    if (!otpMatches) {
      return jsonResponse(
        400,
        {
          error: "otp_invalid",
          valid: false,
          attemptsRemaining,
        },
        corsHeaders,
      );
    }

    const { error: updateError } = await serviceClient
      .from("email_verification_codes")
      .update({ verified: true })
      .eq("id", codeData.id);

    if (updateError) {
      logger.error("Failed to mark code as verified", updateError);
      return jsonResponse(
        500,
        { error: "internal", valid: false },
        corsHeaders,
      );
    }

    if (profileData?.id) {
      const userId = profileData.id;

      const { data: userData, error: userError } =
        await serviceClient.auth.admin.getUserById(userId);

      if (!userError && userData?.user && !userData.user.email_confirmed_at) {
        const { error: confirmError } =
          await serviceClient.auth.admin.updateUserById(userId, {
            email_confirm: true,
          });
        if (confirmError) {
          logger.error("Failed to confirm user email", confirmError, {
            userId,
          });
        }
      }

      const { error: profileUpdateError } = await serviceClient.rpc(
        "set_auth_gate",
        {
          p_user_id: userId,
          p_auth_gate: "none",
        },
      );

      // Also update last_email_verified_at (not covered by set_auth_gate)
      if (!profileUpdateError) {
        const { error: emailVerifiedError } = await serviceClient
          .from("profiles")
          .update({ last_email_verified_at: new Date().toISOString() })
          .eq("id", userId);
        if (emailVerifiedError) {
          logger.warn(
            "Failed to update last_email_verified_at",
            emailVerifiedError,
          );
        }
      }

      if (profileUpdateError) {
        logger.error(
          "Failed to update profile after verify",
          profileUpdateError,
        );
        return jsonResponse(
          500,
          { error: "internal", valid: false },
          corsHeaders,
        );
      }
    }

    await serviceClient
      .from("email_verification_codes")
      .delete()
      .eq("email", email);
    await serviceClient
      .from("email_verification_attempts")
      .delete()
      .eq("email", email);
    await serviceClient
      .from("otp_rate_limits")
      .delete()
      .eq("identifier", email)
      .eq("otp_type", "email_verification");

    return jsonResponse(
      200,
      { success: true, valid: true, message: "Email verified successfully" },
      corsHeaders,
    );
  } catch (err) {
    logger.error("Unhandled error in verify-email-code", err);
    return jsonResponse(500, { error: "internal", valid: false }, corsHeaders);
  }
});
