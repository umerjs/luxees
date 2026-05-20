import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { renderEmail, getSenderInfo } from "../_shared/templates.ts";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { validateAuth, authErrorResponse } from "../_shared/authHelper.ts";
import { userIdSchema } from "../_shared/schemas.ts";
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
  RATE_LIMITS,
} from "../_shared/rateLimit.ts";

const logger = createLogger("send-2fa-code");

const SendCodeSchema = z.object({
  userId: userIdSchema,
  email: z.string().email("Invalid email format").max(255),
  type: z.enum(["enable", "login"]),
});

function generateOtpCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(100000 + (bytes[0] % 900000));
}

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const rateLimitResult = await checkCombinedRateLimit(
      req,
      "send-2fa-code",
      RATE_LIMITS.AUTH_STRICT,
    );
    if (!rateLimitResult.allowed) {
      logger.warn("Rate limit exceeded for send-2fa-code");
      return rateLimitExceededResponse(rateLimitResult, corsHeaders);
    }

    const authResult = await validateAuth(req);
    if (authResult.error || !authResult.user) {
      return authErrorResponse(authResult, corsHeaders);
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body", code: "INVALID_BODY" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const validationResult = SendCodeSchema.safeParse(body);
    if (!validationResult.success) {
      return new Response(
        JSON.stringify({
          error: "Invalid request data",
          code: "VALIDATION_ERROR",
          details: validationResult.error.issues,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const { userId: requestedUserId, email, type } = validationResult.data;
    const authUserId = authResult.user.id;

    if (authUserId !== requestedUserId) {
      logger.warn("User ID mismatch", {
        authUserId,
        requestUserId: requestedUserId,
      });
      return new Response(
        JSON.stringify({
          error: "Unauthorized: Cannot send code for another user",
          code: "USER_MISMATCH",
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const authEmail = authResult.user.email?.trim().toLowerCase();
    if (authEmail && authEmail !== normalizedEmail) {
      logger.warn("Email mismatch for 2FA send", { authUserId, type });
      return new Response(
        JSON.stringify({
          error: "Email does not match your account",
          code: "EMAIL_MISMATCH",
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseService = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: otpRateLimit, error: otpRateError } = await supabaseService.rpc(
      "check_otp_rate_limit",
      {
        p_identifier: authUserId,
        p_otp_type: "two_factor",
        p_max_requests: 5,
        p_window_minutes: 15,
        p_lockout_minutes: 30,
      },
    );

    if (otpRateError) {
      logger.warn("OTP rate limit check failed — continuing", {
        error: otpRateError.message,
        userId: authUserId,
      });
    } else if (otpRateLimit?.[0]?.is_blocked) {
      logger.warn("2FA OTP rate limit exceeded", { userId: authUserId });
      return new Response(
        JSON.stringify({
          error: "Too many verification requests. Please try again later.",
          code: "RATE_LIMITED",
          blocked_until: otpRateLimit[0].blocked_until,
        }),
        {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      logger.error("RESEND_API_KEY not configured");
      return new Response(
        JSON.stringify({
          error: "Email service not configured. Please contact support.",
          code: "EMAIL_NOT_CONFIGURED",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    logger.info("Generating 2FA code", { userId: authUserId, type });

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await supabaseService
      .from("user_2fa_codes")
      .delete()
      .eq("user_id", authUserId)
      .eq("verified", false);

    const { error: insertError } = await supabaseService
      .from("user_2fa_codes")
      .insert({
        user_id: authUserId,
        code,
        expires_at: expiresAt,
        verified: false,
      });

    if (insertError) {
      logger.error("Failed to store 2FA code", insertError, { userId: authUserId });
      return new Response(
        JSON.stringify({
          error: "Failed to generate verification code",
          code: "STORE_FAILED",
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const resend = new Resend(resendApiKey);

    try {
      const { subject, html } = await renderEmail(supabaseService, "Verification Code", {
        code,
      });
      const { storeName, senderEmail } = await getSenderInfo(supabaseService);

      const { error: emailError } = await resend.emails.send({
        from: `${storeName} Security <${senderEmail}>`,
        to: [normalizedEmail],
        subject,
        html,
      });

      if (emailError) {
        logger.error("Resend error", { message: emailError.message, userId: authUserId });

        if (
          emailError.message.includes("domain") ||
          emailError.message.includes("verified")
        ) {
          const { error: fallbackError } = await resend.emails.send({
            from: `${storeName} Security <onboarding@resend.dev>`,
            to: [normalizedEmail],
            subject: `Security Code: ${code}`,
            html,
          });

          if (fallbackError) {
            logger.error("Fallback email failed", {
              message: fallbackError.message,
              userId: authUserId,
            });
            await supabaseService
              .from("user_2fa_codes")
              .delete()
              .eq("user_id", authUserId)
              .eq("code", code);

            return new Response(
              JSON.stringify({
                error: "Failed to send verification email. Please try again.",
                code: "EMAIL_SEND_FAILED",
              }),
              { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
            );
          }
        } else {
          await supabaseService
            .from("user_2fa_codes")
            .delete()
            .eq("user_id", authUserId)
            .eq("code", code);

          return new Response(
            JSON.stringify({
              error: "Failed to send verification email. Please try again.",
              code: "EMAIL_SEND_FAILED",
            }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      }
    } catch (emailErr: unknown) {
      const message = emailErr instanceof Error ? emailErr.message : String(emailErr);
      logger.error("Email sending error", { message, userId: authUserId });
      await supabaseService
        .from("user_2fa_codes")
        .delete()
        .eq("user_id", authUserId)
        .eq("code", code);

      return new Response(
        JSON.stringify({
          error: "Failed to send verification email. Please try again.",
          code: "EMAIL_SEND_FAILED",
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    logger.info("2FA code sent successfully", { userId: authUserId, type });

    return new Response(
      JSON.stringify({
        success: true,
        message: "Verification code sent to your email",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("Unhandled error in send-2fa-code", { message });
    return new Response(
      JSON.stringify({
        error: "Failed to send verification code. Please try again.",
        code: "INTERNAL_ERROR",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    );
  }
});
