import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { renderEmail, getSenderInfo } from "../_shared/templates.ts";
import { isGoogleAuthUser } from "../_shared/authProviders.ts";
import { generateNumericOtp, hashOtp } from "../_shared/otp.ts";

const logger = createLogger("send-email-verification");

const SendVerificationSchema = z.object({
  email: z.string().email("Invalid email format").max(255),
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
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    const authHeader = req.headers.get("Authorization");
    const userClient = authHeader
      ? createClient(env.supabaseUrl, env.anonKey, {
          global: { headers: { Authorization: authHeader } },
        })
      : null;

    const serviceClient = createClient(env.supabaseUrl, env.serviceRoleKey);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(400, { error: "invalid_body" }, corsHeaders);
    }

    const validationResult = SendVerificationSchema.safeParse(body);
    if (!validationResult.success) {
      return jsonResponse(
        400,
        { error: "invalid_request", details: validationResult.error.issues },
        corsHeaders,
      );
    }

    const email = validationResult.data.email.trim().toLowerCase();

    if (userClient) {
      const {
        data: { user },
        error: userErr,
      } = await userClient.auth.getUser();
      if (!userErr && user && isGoogleAuthUser(user)) {
        return jsonResponse(
          400,
          {
            error: "Google sign-in accounts do not require email verification.",
            code: "google_user_no_otp",
          },
          corsHeaders,
        );
      }
    }

    const { data: profile } = await serviceClient
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (profile?.id) {
      const { data: userData, error: userError } =
        await serviceClient.auth.admin.getUserById(profile.id);

      if (!userError && userData?.user && isGoogleAuthUser(userData.user)) {
        return jsonResponse(
          400,
          {
            error: "Google sign-in accounts do not require email verification.",
            code: "google_user_no_otp",
          },
          corsHeaders,
        );
      }
    }

    const { data: rateLimit } = await serviceClient.rpc(
      "check_otp_rate_limit",
      {
        p_identifier: email,
        p_otp_type: "email_verification",
        p_max_requests: 5,
        p_window_minutes: 15,
        p_lockout_minutes: 30,
      },
    );

    if (rateLimit?.[0]?.is_blocked) {
      return jsonResponse(
        429,
        {
          error: "too_many_requests",
          blocked_until: rateLimit[0].blocked_until,
        },
        corsHeaders,
      );
    }

    const code = generateNumericOtp();
    const codeHash = await hashOtp(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await serviceClient
      .from("email_verification_codes")
      .delete()
      .eq("email", email)
      .eq("verified", false);

    const { error: insertError } = await serviceClient
      .from("email_verification_codes")
      .insert({
        email,
        code: codeHash,
        expires_at: expiresAt,
        verified: false,
      });

    if (insertError) {
      logger.error("Failed to store verification code", insertError, { email });
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    await serviceClient.from("otp_rate_limits").upsert(
      {
        identifier: email,
        otp_type: "email_verification",
        request_count:
          (rateLimit?.[0]?.remaining_requests ?? 5) > 0
            ? 6 - (rateLimit?.[0]?.remaining_requests ?? 5)
            : 5,
        first_request_at: new Date().toISOString(),
        last_request_at: new Date().toISOString(),
      },
      { onConflict: "identifier,otp_type" },
    );

    const { subject: renderedSubject, html: renderedHtml } = await renderEmail(
      serviceClient,
      "Verification Code",
      { code },
    );

    const { storeName, senderEmail } = await getSenderInfo(serviceClient);
    if (!senderEmail) {
      logger.error("Sender email not configured");
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    const resend = new Resend(env.resendApiKey);
    const { error: emailError } = await resend.emails.send({
      from: `${storeName} <${senderEmail}>`,
      to: [email],
      subject: renderedSubject,
      html: renderedHtml,
    });

    if (emailError) {
      logger.error("Failed to send verification email", emailError, { email });
      await serviceClient
        .from("email_verification_codes")
        .delete()
        .eq("email", email)
        .eq("verified", false);
      return jsonResponse(500, { error: "internal" }, corsHeaders);
    }

    logger.info("Email verification code sent successfully", { email });

    return jsonResponse(
      200,
      { success: true, message: "Verification code sent to your email" },
      corsHeaders,
    );
  } catch (err) {
    logger.error("Unhandled error in send-email-verification", err);
    return jsonResponse(500, { error: "internal" }, corsHeaders);
  }
});
