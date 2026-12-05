import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { getCorsHeaders } from "../_shared/cors.ts";
import { generateNumericOtp, hashOtp } from "../_shared/otp.ts";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "../_shared/rateLimit.ts";
import { createErrorResponse, AppError } from "../_shared/errorHandler.ts";
import { normalizePhone, detectOperator } from "../_shared/phone.ts";

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const { phone, context = "signup", user_id } = await req.json();

    if (!phone) {
      throw new AppError("INVALID_REQUEST", {
        message: "Phone number is required",
        statusCode: 400,
        isPublic: true,
      });
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      return new Response(
        JSON.stringify({ error: "Invalid phone number format" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const operator = detectOperator(normalizedPhone);
    if (!operator) {
      return new Response(
        JSON.stringify({
          error: "Phone number does not belong to a Pakistani mobile network",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const rateResult = await checkRateLimit(
      `phone_otp:${normalizedPhone}`,
      "send-phone-otp",
      { requests: 3, windowSeconds: 600 },
    );

    if (!rateResult.allowed) {
      return rateLimitExceededResponse(rateResult, corsHeaders);
    }

    // Check SMS config before storing a code nobody can receive. The client
    // treats SERVICE_UNAVAILABLE as "phone verification is switched off".
    const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioAuth = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioFrom = Deno.env.get("TWILIO_FROM_NUMBER");

    if (!twilioSid || !twilioAuth || !twilioFrom) {
      throw new AppError("SERVICE_UNAVAILABLE", {
        message: "SMS service not configured",
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    await supabase
      .from("phone_otp_codes")
      .update({ verified: true })
      .eq("phone", normalizedPhone)
      .eq("verified", false);

    const code = generateNumericOtp();
    const code_hash = await hashOtp(code);

    const { error: insertError } = await supabase
      .from("phone_otp_codes")
      .insert({
        phone: normalizedPhone,
        user_id: user_id ?? null,
        code_hash,
        context,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      });

    if (insertError) {
      throw new AppError("INTERNAL_ERROR", { cause: insertError });
    }

    const smsBody = `Your Luxee verification code is: ${code}. Valid for 10 minutes. Do not share this code.`;

    const twilioRes = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(`${twilioSid}:${twilioAuth}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          To: normalizedPhone,
          From: twilioFrom,
          Body: smsBody,
        }),
      },
    );

    if (!twilioRes.ok) {
      const err = await twilioRes.json().catch(() => ({}));
      throw new Error(`Twilio error: ${err.message ?? twilioRes.statusText}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return createErrorResponse(err, corsHeaders);
  }
});
