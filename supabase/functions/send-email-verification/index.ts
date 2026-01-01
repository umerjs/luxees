import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { createLogger } from '../_shared/logger.ts';
import { getCorsHeaders } from '../_shared/cors.ts';

const logger = createLogger('send-email-verification');

const SendVerificationSchema = z.object({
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
    const validationResult = SendVerificationSchema.safeParse(body);
    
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

    logger.info('Sending email verification OTP', { email });

    // Check rate limiting for this email
    const { data: rateLimit } = await supabase.rpc('check_otp_rate_limit', {
      p_identifier: email,
      p_otp_type: 'email_verification',
      p_max_requests: 5,
      p_window_minutes: 15,
      p_lockout_minutes: 30
    });

    if (rateLimit && rateLimit[0]?.is_blocked) {
      const blockedUntil = rateLimit[0].blocked_until;
      logger.warn('Rate limit exceeded for email verification', { email, blockedUntil });
      return new Response(
        JSON.stringify({ 
          error: 'Too many verification requests. Please try again later.',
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
    
    // Set expiration time (10 minutes from now)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    // Delete any existing unexpired codes for this email
    await supabase
      .from('email_verification_codes')
      .delete()
      .eq('email', email)
      .eq('verified', false);

    // Store the code in the database
    const { error: insertError } = await supabase
      .from('email_verification_codes')
      .insert({
        email: email,
        code: code,
        expires_at: expiresAt,
        verified: false
      });

    if (insertError) {
      logger.error('Failed to store verification code', insertError, { email });
      throw insertError;
    }

    // Update rate limit tracking
    await supabase
      .from('otp_rate_limits')
      .upsert({
        identifier: email,
        otp_type: 'email_verification',
        request_count: (rateLimit?.[0]?.remaining_requests ?? 5) > 0 ? 
          (6 - (rateLimit?.[0]?.remaining_requests ?? 5)) : 5,
        first_request_at: new Date().toISOString(),
        last_request_at: new Date().toISOString()
      }, {
        onConflict: 'identifier,otp_type'
      });

    // Send email with the code
    const { error: emailError } = await resend.emails.send({
      from: 'Cozy Threads <onboarding@resend.dev>',
      to: [email],
      subject: 'Verify Your Email Address',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #d97706; margin: 0;">Cozy Threads Emporium</h1>
          </div>
          <h2 style="color: #333; text-align: center;">Verify Your Email</h2>
          <p style="font-size: 16px; color: #555; text-align: center;">
            Thank you for signing up! Please use the verification code below to complete your registration.
          </p>
          <div style="background: linear-gradient(135deg, #fef3c7 0%, #fce7f3 100%); padding: 30px; border-radius: 12px; text-align: center; margin: 30px 0;">
            <p style="font-size: 14px; color: #666; margin: 0 0 10px 0;">Your verification code is:</p>
            <h1 style="font-size: 48px; letter-spacing: 8px; color: #d97706; margin: 0; font-weight: bold;">${code}</h1>
          </div>
          <p style="font-size: 14px; color: #666; text-align: center;">
            This code will expire in <strong>10 minutes</strong>.
          </p>
          <p style="font-size: 14px; color: #666; text-align: center;">
            If you didn't create an account, you can safely ignore this email.
          </p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;" />
          <p style="font-size: 12px; color: #999; text-align: center;">
            This is an automated message from Cozy Threads Emporium.
          </p>
        </div>
      `,
    });

    if (emailError) {
      logger.error('Failed to send verification email', emailError, { email });
      throw emailError;
    }

    logger.info('Email verification code sent successfully', { email });

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Verification code sent to your email'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error: any) {
    logger.error('Unhandled error in send-email-verification', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to send verification code'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
