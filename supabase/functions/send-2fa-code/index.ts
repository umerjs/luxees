import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { renderEmail, getSenderInfo } from "../_shared/templates.ts";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { userIdSchema } from "../_shared/schemas.ts";
import { generateNumericOtp, hashOtp } from "../_shared/otp.ts";

const logger = createLogger("send-2fa-code");

const SendCodeSchema = z.object({
  userId: userIdSchema,
  email: z.string().email("Invalid email format").max(255),
  type: z.enum(["enable", "login"]),
});

interface SupabaseEnv {
  supabaseUrl: string;
  anonKey: string;
  serviceRoleKey: string;
  resendApiKey: string;
}

function readSupabaseEnv(): SupabaseEnv | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !resendApiKey) {
    return null;
  }
  return { supabaseUrl, anonKey, serviceRoleKey, resendApiKey };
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
  return msg.includes("does not exist") || msg.includes("relation");
}

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "method_not_allowed" }, corsHeaders);
  }

  try {
    const env = readSupabaseEnv();
    if (!env) {
      logger.error("Missing required environment variables");
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse(401, { error: "unauthorized" }, corsHeaders);
    }

    const userClient = createClient(env.supabaseUrl, env.anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const serviceClient = createClient(env.supabaseUrl, env.serviceRoleKey);

    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();

    if (userErr || !user) {
      return jsonResponse(401, { error: "unauthorized" }, corsHeaders);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(400, { error: "invalid_body" }, corsHeaders);
    }

    const validationResult = SendCodeSchema.safeParse(body);
    if (!validationResult.success) {
      return jsonResponse(
        400,
        { error: "invalid_request", details: validationResult.error.issues },
        corsHeaders,
      );
    }

    const { userId: requestedUserId, email, type } = validationResult.data;

    if (user.id !== requestedUserId) {
      return jsonResponse(403, { error: "forbidden" }, corsHeaders);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const authEmail = user.email?.trim().toLowerCase();
    if (authEmail && authEmail !== normalizedEmail) {
      return jsonResponse(403, { error: "email_mismatch" }, corsHeaders);
    }

    // ── Rate limit (skip if check_otp_rate_limit RPC doesn't exist) ──
    const { data: otpRateLimit, error: otpRateError } = await serviceClient.rpc(
      "check_otp_rate_limit",
      {
        p_identifier: user.id,
        p_otp_type: "two_factor",
        p_max_requests: 5,
        p_window_minutes: 15,
        p_lockout_minutes: 30,
      },
    );

    if (otpRateError) {
      if (!isSchemaError(otpRateError)) {
        logger.warn("OTP rate limit check failed (non-fatal)", otpRateError);
      } else {
        logger.warn("check_otp_rate_limit RPC missing, skipping rate limit");
      }
    }

    if (otpRateLimit?.[0]?.is_blocked) {
      return jsonResponse(
        429,
        {
          error: "too_many_requests",
          blocked_until: otpRateLimit[0].blocked_until,
        },
        corsHeaders,
      );
    }

    const code = generateNumericOtp();
    const codeHash = await hashOtp(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await serviceClient
      .from("user_2fa_codes")
      .delete()
      .eq("user_id", user.id)
      .eq("verified", false);

    // ── Store OTP (always store plaintext code; include code_hash if column exists) ──
    const codeRecord: Record<string, unknown> = {
      user_id: user.id,
      expires_at: expiresAt,
      verified: false,
    };

    const { error: insertError } = await serviceClient
      .from("user_2fa_codes")
      .insert({
        ...codeRecord,
        code,
        code_hash: codeHash,
      });

    if (insertError) {
      if (isSchemaError(insertError)) {
        const msg = insertError.message.toLowerCase();
        if (msg.includes("code_hash")) {
          logger.warn("code_hash column missing, storing plaintext only");
          const { error: fallbackError } = await serviceClient
            .from("user_2fa_codes")
            .insert({ ...codeRecord, code });
          if (fallbackError) {
            logger.error(
              "Failed to store 2FA code (plaintext)",
              fallbackError,
              { userId: user.id },
            );
            return jsonResponse(500, { error: "internal" }, corsHeaders);
          }
        } else if (msg.includes("code") && !msg.includes("code_hash")) {
          logger.warn("code column missing, storing hash only");
          const { error: fallbackError } = await serviceClient
            .from("user_2fa_codes")
            .insert({ ...codeRecord, code_hash: codeHash });
          if (fallbackError) {
            logger.error("Failed to store 2FA code (hash)", fallbackError, {
              userId: user.id,
            });
            return jsonResponse(500, { error: "internal" }, corsHeaders);
          }
        } else {
          logger.error("Failed to store 2FA code", insertError, {
            userId: user.id,
          });
          return jsonResponse(500, { error: "internal" }, corsHeaders);
        }
      } else {
        logger.error("Failed to store 2FA code", insertError, {
          userId: user.id,
        });
        return jsonResponse(500, { error: "internal" }, corsHeaders);
      }
    }

    const { subject, html } = await renderEmail(
      serviceClient,
      "Verification Code",
      { code },
    );
    const { storeName, senderEmail } = await getSenderInfo(serviceClient);

    if (!senderEmail) {
      logger.error("Sender email not configured");
      await serviceClient
        .from("user_2fa_codes")
        .delete()
        .eq("user_id", user.id)
        .eq("verified", false);
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    const resend = new Resend(env.resendApiKey);
    const { error: emailError } = await resend.emails.send({
      from: `${storeName} Security <${senderEmail}>`,
      to: [normalizedEmail],
      subject,
      html,
    });

    if (emailError) {
      logger.error("Failed to send 2FA email", emailError, { userId: user.id });
      await serviceClient
        .from("user_2fa_codes")
        .delete()
        .eq("user_id", user.id)
        .eq("verified", false);
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    logger.info("2FA code sent successfully", { userId: user.id, type });

    return jsonResponse(
      200,
      { success: true, message: "Verification code sent to your email" },
      corsHeaders,
    );
  } catch (err) {
    logger.error("Unhandled error in send-2fa-code", err);
    return jsonResponse(500, { error: "internal" }, corsHeaders);
  }
});
