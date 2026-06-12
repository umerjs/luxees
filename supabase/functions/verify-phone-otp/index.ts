import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { getCorsHeaders } from "../_shared/cors.ts";
import { hashOtp } from "../_shared/otp.ts";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "../_shared/rateLimit.ts";
import { createErrorResponse, AppError } from "../_shared/errorHandler.ts";

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const { phone, code, context = "signup", user_id } = await req.json();

    if (!phone || !code) {
      throw new AppError("INVALID_REQUEST", {
        message: "Phone and code are required",
        statusCode: 400,
        isPublic: true,
      });
    }

    const rateResult = await checkRateLimit(
      `phone_verify:${phone}`,
      "verify-phone-otp",
      {
        requests: 5,
        windowSeconds: 600,
      },
    );

    if (!rateResult.allowed) {
      return rateLimitExceededResponse(rateResult, corsHeaders);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const code_hash = await hashOtp(code);

    const { data: codeRows, error: fetchError } = await supabase
      .from("phone_otp_codes")
      .select("id")
      .eq("phone", phone)
      .eq("code_hash", code_hash)
      .eq("verified", false)
      .eq("context", context)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    if (fetchError) {
      throw new AppError("INTERNAL_ERROR", { cause: fetchError });
    }

    const codeData = codeRows?.[0];

    if (!codeData) {
      return new Response(
        JSON.stringify({
          error: "Invalid or expired code",
          code: "INVALID_OTP",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const { error: updateError } = await supabase
      .from("phone_otp_codes")
      .update({ verified: true })
      .eq("id", codeData.id);

    if (updateError) {
      throw new AppError("INTERNAL_ERROR", { cause: updateError });
    }

    if (user_id) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          phone,
          phone_verified: true,
          phone_verified_at: new Date().toISOString(),
        })
        .eq("id", user_id);

      if (profileError) {
        throw new AppError("INTERNAL_ERROR", { cause: profileError });
      }
    }

    return new Response(
      JSON.stringify({ success: true, phone_verified: true }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err) {
    return createErrorResponse(err, corsHeaders);
  }
});
