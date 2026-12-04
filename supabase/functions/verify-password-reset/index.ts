import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

const logger = createLogger("verify-password-reset");

const VerifyResetSchema = z.object({
  email: z.string().email("Invalid email format").max(255),
  code: z
    .string()
    .length(6, { error: "Code must be 6 digits" })
    .regex(/^\d+$/, { error: "Code must contain only digits" }),
  newPassword: z
    .string()
    .min(8, { error: "Password must be at least 8 characters" })
    .regex(/[a-z]/, { error: "Password must contain a lowercase letter" })
    .regex(/[A-Z]/, { error: "Password must contain an uppercase letter" })
    .regex(/\d/, { error: "Password must contain a number" })
    .regex(/[@$!%*?&#^()_+=\-[]{};:,.<>]/, {
      error: "Password must contain a special character",
    }),
});

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json();
    const validationResult = VerifyResetSchema.safeParse(body);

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

    const { email, code, newPassword } = validationResult.data;

    logger.info("Verifying password reset code", { email });

    // Find the valid code for this email
    // Security: HIGH-004 fix - Verify the hash of the provided code
    const { data: allCodes, error: fetchError } = await supabase
      .from("password_reset_codes")
      .select("*")
      .eq("email", email)
      .eq("used", false)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (fetchError || !allCodes || allCodes.length === 0) {
      logger.warn("No valid reset codes found", { email });
      return new Response(
        JSON.stringify({
          error: "Invalid or expired reset code",
          valid: false,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    // Hash the provided code and compare with stored hashes
    const encoder = new TextEncoder();
    const codeData = encoder.encode(code);
    const hashBuffer = await crypto.subtle.digest("SHA-256", codeData);
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const codeDataMatch = allCodes.find(
      (c: { code_hash: string }) => c.code_hash === hashHex,
    );

    if (!codeDataMatch) {
      logger.warn("Invalid password reset code attempt", { email });
      return new Response(
        JSON.stringify({
          error: "Invalid or expired reset code",
          valid: false,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    const targetCodeId = codeDataMatch.id;

    // Find user by email via profiles table (avoids expensive listUsers)
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (profileError || !profileData) {
      logger.error("User not found during password reset", { email });
      return new Response(
        JSON.stringify({
          error: "User not found",
          valid: false,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    // Update the user's password using admin API
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      profileData.id,
      { password: newPassword },
    );

    if (updateError) {
      logger.error("Failed to update password", updateError, { email });
      throw updateError;
    }

    // Mark the code as used
    await supabase
      .from("password_reset_codes")
      .update({ used: true })
      .eq("id", targetCodeId);

    // Delete all codes for this email
    await supabase.from("password_reset_codes").delete().eq("email", email);

    // Clear rate limit for this email
    await supabase
      .from("otp_rate_limits")
      .delete()
      .eq("identifier", email)
      .eq("otp_type", "password_reset");

    logger.info("Password reset completed successfully", { email });

    return new Response(
      JSON.stringify({
        success: true,
        valid: true,
        message: "Password has been reset successfully",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error: any) {
    logger.error("Unhandled error in verify-password-reset", error);
    return new Response(
      JSON.stringify({
        error: error.message || "Failed to reset password",
        valid: false,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    );
  }
});
