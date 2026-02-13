import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { createLogger } from '../_shared/logger.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { renderEmail, getSenderInfo } from "../_shared/templates.ts";

const logger = createLogger('send-password-reset');

const SendResetSchema = z.object({
  email: z.string().email({ message: "Invalid email format" }).max(255),
});

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const body = await req.json();
    const validationResult = SendResetSchema.safeParse(body);

    if (!validationResult.success) {
      return new Response(
        JSON.stringify({ error: 'Invalid request data', details: validationResult.error.errors }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400
        }
      );
    }

    const { email } = validationResult.data;

    logger.info('Processing password reset request', { email });

    // Check if user exists by looking up profile (avoids expensive listUsers)
    const { data: profileData } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    // Always return success to prevent email enumeration attacks
    // But only send email if user exists
    if (!profileData) {
      logger.info('Password reset requested for non-existent email', { email });
      return new Response(
        JSON.stringify({
          success: true,
          message: 'If an account exists with this email, a reset code will be sent.'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      );
    }

    // Check rate limiting
    const { data: rateLimit } = await supabase.rpc('check_otp_rate_limit', {
      p_identifier: email,
      p_otp_type: 'password_reset',
      p_max_requests: 5,
      p_window_minutes: 15,
      p_lockout_minutes: 30
    });

    if (rateLimit && rateLimit[0]?.is_blocked) {
      const blockedUntil = rateLimit[0].blocked_until;
      logger.warn('Rate limit exceeded for password reset', { email, blockedUntil });
      return new Response(
        JSON.stringify({
          error: 'Too many reset requests. Please try again later.',
          blocked_until: blockedUntil
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 429
        }
      );
    }

    // Generate 6-digit OTP code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // Set expiration time (15 minutes from now)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // Delete any existing codes for this email
    await supabase
      .from('password_reset_codes')
      .delete()
      .eq('email', email);

    // Store the code in the database
    const { error: insertError } = await supabase
      .from('password_reset_codes')
      .insert({
        email: email,
        code: code,
        expires_at: expiresAt,
        used: false
      });

    if (insertError) {
      logger.error('Failed to store reset code', insertError, { email });
      throw insertError;
    }

    // Update rate limit tracking
    await supabase
      .from('otp_rate_limits')
      .upsert({
        identifier: email,
        otp_type: 'password_reset',
        request_count: (rateLimit?.[0]?.remaining_requests ?? 5) > 0 ?
          (6 - (rateLimit?.[0]?.remaining_requests ?? 5)) : 5,
        first_request_at: new Date().toISOString(),
        last_request_at: new Date().toISOString()
      }, {
        onConflict: 'identifier,otp_type'
      });

    // Send email with the code
    const { subject, html } = await renderEmail(supabase, "Password Reset", {
      resetCode: code,
      expiryTime: "15 minutes"
    });

    const { storeName, senderEmail } = await getSenderInfo(supabase);

    const { error: emailError } = await resend.emails.send({
      from: `${storeName} <${senderEmail}>`,
      to: [email],
      subject: subject,
      html: html,
    });

    if (emailError) {
      logger.error('Failed to send password reset email', emailError, { email });
      throw emailError;
    }

    logger.info('Password reset code sent successfully', { email });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'If an account exists with this email, a reset code will be sent.'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error: any) {
    logger.error('Unhandled error in send-password-reset', error);
    return new Response(
      JSON.stringify({
        error: error.message || 'Failed to process password reset request'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});
