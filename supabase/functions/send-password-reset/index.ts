import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { renderEmail, getSenderInfo } from "../_shared/templates.ts";
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
  RATE_LIMITS,
} from "../_shared/rateLimit.ts";

const logger = createLogger("send-password-reset");

// Security: Stricter rate limits for password reset to prevent abuse
const PASSWORD_RESET_RATE_LIMIT = { requests: 3, windowSeconds: 300 }; // 3 requests per 5 minutes

const SendResetSchema = z.object({
  email: z.string().email({ message: "Invalid email format" }).max(255),
});

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Security: Apply Redis-based rate limiting first (more robust than database-only)
    const rateLimitResult = await checkCombinedRateLimit(
      req,
      "password-reset",
      PASSWORD_RESET_RATE_LIMIT,
    );
    if (!rateLimitResult.allowed) {
      logger.warn("Rate limit exceeded for password reset endpoint");
      return rateLimitExceededResponse(rateLimitResult, corsHeaders);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json();
    const validationResult = SendResetSchema.safeParse(body);

    if (!validationResult.success) {
      return new Response(
        JSON.stringify({
          error: "Invalid request data",
          details: validationResult.error.errors,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const { email } = validationResult.data;

    logger.info("Processing password reset request", {
      email: email.replace(/(.{2}).*@/, "$1***@"),
    });

    // Check if user exists by looking up profile (avoids expensive listUsers)
    const { data: profileData } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    // Security: Always return success to prevent email enumeration attacks
    // But only send email if user exists
    if (!profileData) {
      logger.info("Password reset requested for non-existent email");
      return new Response(
        JSON.stringify({
          success: true,
          message:
            "If an account exists with this email, a reset code will be sent.",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        },
      );
    }

    // Security: Additional database-level rate limiting as defense in depth
    const { data: rateLimit } = await supabase.rpc("check_otp_rate_limit", {
      p_identifier: email,
      p_otp_type: "password_reset",
      p_max_requests: 3,
      p_window_minutes: 5,
      p_lockout_minutes: 30,
    });

    if (rateLimit && rateLimit[0]?.is_blocked) {
      const blockedUntil = rateLimit[0].blocked_until;
      logger.warn("Database rate limit exceeded for password reset", {
        blockedUntil,
      });
      return new Response(
        JSON.stringify({
          error: "Too many reset requests. Please try again later.",
          retryAfter: 300,
        }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": "300",
          },
          status: 429,
        },
      );
    }

    // Security: Generate cryptographically secure OTP code
    // Security: HIGH-004 fix — Generate high-entropy OTP and store its SHA-256 hash.
    // OTPs must never be stored in plaintext.
    const randomBytes = new Uint8Array(3);
    crypto.getRandomValues(randomBytes);
    const code = Array.from(randomBytes)
      .map((b) => b.toString(10).padStart(2, "0"))
      .join("")
      .substring(0, 6); // 6-digit numeric string

    // Hash the code for database storage
    const encoder = new TextEncoder();
    const codeData = encoder.encode(code);
    const hashBuffer = await crypto.subtle.digest("SHA-256", codeData);
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15); // 15 minute expiry

    // Delete any existing codes for this email
    await supabase.from("password_reset_codes").delete().eq("email", email);

    // Store the hash, send the plaintext
    const { error: insertError } = await supabase
      .from("password_reset_codes")
      .insert({
        email: email,
        code_hash: hashHex,
        expires_at: expiresAt.toISOString(),
        used: false,
      });

    if (insertError) {
      logger.error("Failed to store reset code", insertError);
      throw insertError;
    }

    // Update rate limit tracking
    await supabase.from("otp_rate_limits").upsert(
      {
        identifier: email,
        otp_type: "password_reset",
        request_count:
          (rateLimit?.[0]?.remaining_requests ?? 3) > 0
            ? 4 - (rateLimit?.[0]?.remaining_requests ?? 3)
            : 3,
        first_request_at: new Date().toISOString(),
        last_request_at: new Date().toISOString(),
      },
      {
        onConflict: "identifier,otp_type",
      },
    );

    // Send email with the code
    const { subject, html } = await renderEmail(supabase, "Password Reset", {
      resetCode: code,
      expiryTime: "15 minutes",
    });

    const { storeName, senderEmail } = await getSenderInfo(supabase);

    const { error: emailError } = await resend.emails.send({
      from: `${storeName} <${senderEmail}>`,
      to: [email],
      subject: subject,
      html: html,
    });

    if (emailError) {
      logger.error("Failed to send password reset email", emailError);
      throw emailError;
    }

    logger.info("Password reset code sent successfully");

    return new Response(
      JSON.stringify({
        success: true,
        message:
          "If an account exists with this email, a reset code will be sent.",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error: any) {
    logger.error("Unhandled error in send-password-reset", error);
    // Security: Don't expose internal error details
    return new Response(
      JSON.stringify({
        error: "An error occurred. Please try again later.",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    );
  }
});
