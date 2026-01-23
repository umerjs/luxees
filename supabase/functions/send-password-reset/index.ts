import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { createLogger } from '../_shared/logger.ts';
import { getCorsHeaders } from '../_shared/cors.ts';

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

    // Check if user exists
    const { data: userData, error: userError } = await supabase.auth.admin.listUsers();
    const userExists = userData?.users?.some(u => u.email === email);

    // Always return success to prevent email enumeration attacks
    // But only send email if user exists
    if (!userExists) {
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
    const { error: emailError } = await resend.emails.send({
      from: 'Luxee Store <hello@verification.luxee.store>',
      to: [email],
      subject: 'Reset Your Password - Luxee Store',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f8f6f3;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f6f3; padding: 40px 20px;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background: white; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); overflow: hidden;">
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%); padding: 40px; text-align: center;">
                      <h1 style="color: #d4af37; margin: 0; font-size: 28px; font-weight: bold;">LUXEE</h1>
                      <p style="color: rgba(255,255,255,0.7); margin: 8px 0 0; font-size: 14px;">Password Reset</p>
                    </td>
                  </tr>
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px;">
                      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Reset Your Password</h2>
                      <p style="color: #4a4a5a; line-height: 1.7; margin: 0 0 20px;">
                        We received a request to reset your password. Use the code below to complete the process:
                      </p>
                      <div style="background: #f8f6f3; padding: 30px; margin: 25px 0; text-align: center; border-radius: 8px; border: 2px solid #d4af37;">
                        <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #d4af37; margin: 0;">${code}</p>
                      </div>
                      <p style="color: #4a4a5a; line-height: 1.7; margin: 0 0 10px;">
                        This code will expire in <strong>15 minutes</strong>.
                      </p>
                      <p style="color: #6a6a7a; font-size: 14px; line-height: 1.7; margin: 20px 0 0;">
                        If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.
                      </p>
                    </td>
                  </tr>
                  <!-- Footer -->
                  <tr>
                    <td style="background: #f8f6f3; padding: 30px; text-align: center; border-top: 1px solid #e8e6e3;">
                      <p style="color: #6a6a7a; font-size: 12px; margin: 0;">
                        © 2024 Luxee Store. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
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
