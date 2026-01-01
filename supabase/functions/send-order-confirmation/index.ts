import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { render } from "https://esm.sh/@react-email/render@0.0.17";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Environment Variables
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const INTERNAL_SECRET = Deno.env.get('INTERNAL_FUNCTION_SECRET');

if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY not set');
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase env vars missing');

const resend = new Resend(RESEND_API_KEY);
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

import { getCorsHeaders } from '../_shared/cors.ts';

// Get CORS headers with proper origin validation
const getCorsHeadersForRequest = (origin: string | null) => getCorsHeaders(origin);

// Validation Schema
const EmailRequestSchema = z.object({
  type: z.enum(['confirmation', 'shipped', 'delivered', 'welcome', 'job_application', 'admin_order_notification']),
  order_id: z.string().uuid().optional(),
  user_id: z.string().uuid().optional(),
  tracking_number: z.string().optional(),
  tracking_url: z.union([z.string().url(), z.literal(''), z.undefined()]).optional(),
  // Job application fields
  applicationId: z.string().uuid().optional(),
  jobTitle: z.string().optional(),
  applicantName: z.string().optional(),
  applicantEmail: z.string().email().optional(),
  adminEmails: z.array(z.string().email()).optional(),
  // Admin notification fields
  orderNumber: z.string().optional(),
  orderAmount: z.number().optional(),
  customerEmail: z.string().email().optional(),
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeadersForRequest(origin);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Verify internal authentication if secret is configured
  if (INTERNAL_SECRET) {
    const requestSecret = req.headers.get('x-internal-secret');
    if (requestSecret !== INTERNAL_SECRET) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  }

  try {
    const body = await req.json();
    const validatedData = EmailRequestSchema.parse(body);

    console.log('Processing email:', validatedData);

    let subject = '';
    let html = '';
    let toEmail = '';

    // Handle different email types
    if (validatedData.type === 'welcome' && validatedData.user_id) {
      // Fetch user profile
      const { data: profile, error: profileError } = await supabaseClient
        .from('profiles')
        .select('email, full_name')
        .eq('id', validatedData.user_id)
        .maybeSingle();

      if (profileError || !profile?.email) {
        console.error('Profile fetch error:', profileError);
        throw new Error('User profile not found');
      }

      // Check notification preferences for welcome emails
      const { data: prefs } = await supabaseClient
        .from('notification_preferences')
        .select('marketing_emails')
        .eq('user_id', validatedData.user_id)
        .maybeSingle();

      // Skip email if user has disabled marketing emails
      if (prefs && !prefs.marketing_emails) {
        console.log('User has disabled marketing emails');
        return new Response(
          JSON.stringify({ success: true, skipped: true, reason: 'User preferences' }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
          }
        );
      }

      toEmail = profile.email;
      subject = 'Welcome to Luxurious Store!';

      html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 20px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden;">
              <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 40px 30px; text-align: center;">
                <div style="font-size: 48px; margin: 0 0 10px;">👋</div>
                <h1 style="color: #d4af37; font-size: 28px; font-weight: 700; margin: 0;">Welcome to Luxurious Store!</h1>
              </div>
              <div style="padding: 30px;">
                <p style="color: #333; font-size: 16px; line-height: 26px; margin: 15px 0;">Hi ${profile.full_name || 'Customer'},</p>
                <p style="color: #333; font-size: 16px; line-height: 26px; margin: 15px 0;">
                  Thank you for joining Luxurious Store! We're thrilled to have you as part of our fashion community.
                </p>
                <div style="background-color: #f8f5e6; border: 2px solid #d4af37; border-radius: 8px; padding: 25px; margin: 25px 0;">
                  <h2 style="color: #d4af37; font-size: 22px; font-weight: 700; margin: 0 0 15px; text-align: center;">What's Next?</h2>
                  <p style="color: #333; font-size: 16px; line-height: 28px; margin: 0;">
                    🛍️ Explore our latest collections<br>
                    💰 Enjoy Cash on Delivery payment<br>
                    🚚 Choose Standard (7 days) or Express (3 days) delivery<br>
                    ⭐ Get exclusive member deals
                  </p>
                </div>
                <div style="background-color: #e8f4fd; border: 2px solid #3b82f6; border-radius: 8px; padding: 20px; margin: 25px 0;">
                  <h3 style="color: #1e40af; font-size: 16px; font-weight: 600; margin: 0 0 10px;">🚚 Delivery Options</h3>
                  <p style="color: #1e40af; font-size: 14px; line-height: 24px; margin: 5px 0;">
                    <strong>Standard Delivery:</strong> 5-7 business days - $5.99<br>
                    <strong>Express Delivery:</strong> 2-3 business days - $14.99
                  </p>
                </div>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${req.headers.get('origin')}/products" style="background-color: #d4af37; border-radius: 6px; color: #1a1a2e; font-size: 16px; font-weight: 600; text-decoration: none; display: inline-block; padding: 14px 40px;">
                    Start Shopping
                  </a>
                </div>
                <hr style="border: none; border-top: 1px solid #e6ebf1; margin: 30px 0;">
                <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0;">
                  <h3 style="color: #333; font-size: 18px; font-weight: 600; margin: 0 0 15px;">Quick Tips:</h3>
                  <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
                    • <strong>Save your favorites:</strong> Add items to your wishlist for easy access later
                  </p>
                  <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
                    • <strong>Track orders:</strong> View all your orders in your account dashboard
                  </p>
                  <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
                    • <strong>Secure checkout:</strong> We protect your personal information
                  </p>
                </div>
                <p style="color: #333; font-size: 16px; line-height: 26px; margin: 15px 0;">
                  If you have any questions, our support team is here to help at support@luxuriousstore.com
                </p>
                <p style="color: #333; font-size: 16px; line-height: 26px; margin: 25px 0 15px; font-style: italic;">
                  Happy shopping!<br>
                  The Luxurious Store Team
                </p>
              </div>
              <div style="border-top: 1px solid #e6ebf1; padding: 20px 30px; text-align: center;">
                <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                  You're receiving this email because you created an account at Luxurious Store using ${profile.email}
                </p>
                <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                  © ${new Date().getFullYear()} Luxurious Store. All rights reserved.
                </p>
              </div>
            </div>
          </body>
        </html>
      `;

    } else if (validatedData.order_id) {
      // Fetch order details
      const { data: order, error: orderError } = await supabaseClient
        .from('orders')
        .select('*')
        .eq('id', validatedData.order_id)
        .single();

      if (orderError || !order) {
        console.error('Order fetch error:', orderError);
        throw new Error('Order not found');
      }

      // Fetch user profile separately
      const { data: profile, error: profileError } = await supabaseClient
        .from('profiles')
        .select('email, full_name')
        .eq('id', order.user_id)
        .single();

      if (profileError || !profile?.email) {
        console.error('Profile fetch error:', profileError);
        throw new Error('User profile not found');
      }

      // Fetch order items separately
      const { data: orderItems, error: itemsError } = await supabaseClient
        .from('order_items')
        .select('product_name, quantity, price')
        .eq('order_id', validatedData.order_id);

      if (itemsError) {
        console.error('Order items fetch error:', itemsError);
        throw new Error('Failed to fetch order items');
      }

      const userEmail = profile.email;
      const userName = profile.full_name || 'Customer';

      // Check notification preferences
      const { data: prefs } = await supabaseClient
        .from('notification_preferences')
        .select('order_confirmation, order_shipped, order_delivered')
        .eq('user_id', order.user_id)
        .maybeSingle();

      toEmail = userEmail;

      // Generate appropriate email based on type
      if (validatedData.type === 'confirmation') {
        // Check if user wants confirmation emails
        if (prefs && !prefs.order_confirmation) {
          console.log('User has disabled order confirmation emails');
          return new Response(
            JSON.stringify({ success: true, skipped: true, reason: 'User preferences' }),
            { 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              status: 200,
            }
          );
        }

        subject = `Order Confirmation - ${order.order_number}`;
        
        const itemsHtml = orderItems.map(item => `
          <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 12px 8px;">
              <p style="margin: 0; font-size: 14px; color: #333;">${item.product_name}</p>
            </td>
            <td style="padding: 12px 8px; text-align: center;">
              <p style="margin: 0; font-size: 14px; color: #333;">x${item.quantity}</p>
            </td>
            <td style="padding: 12px 8px; text-align: right;">
              <p style="margin: 0; font-size: 14px; color: #333;">$${(item.price * item.quantity).toFixed(2)}</p>
            </td>
          </tr>
        `).join('');

        html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
                <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                  <h1 style="color: #d4af37; font-size: 32px; font-weight: 700; margin: 0;">Luxurious Store</h1>
                </div>
                <div style="padding: 30px;">
                  <h2 style="color: #333; font-size: 24px; font-weight: 700; margin: 0 0 20px;">Thank You for Your Order!</h2>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">Hi ${userName},</p>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">
                    We've received your order and it's being processed. Here are your order details:
                  </p>
                  <div style="background-color: #f8f5e6; border: 2px solid #d4af37; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #333; font-size: 14px; line-height: 24px; margin: 5px 0;">
                      <strong>Order Number:</strong> ${order.order_number}
                    </p>
                    <p style="color: #333; font-size: 14px; line-height: 24px; margin: 5px 0;">
                      <strong>Order Date:</strong> ${new Date(order.created_at).toLocaleDateString()}
                    </p>
                    <p style="color: #333; font-size: 14px; line-height: 24px; margin: 5px 0;">
                      <strong>Status:</strong> <span style="color: #d4af37; font-weight: 700;">${order.status.toUpperCase()}</span>
                    </p>
                    <p style="color: #333; font-size: 14px; line-height: 24px; margin: 5px 0;">
                      <strong>Payment:</strong> Cash on Delivery
                    </p>
                  </div>
                  <h3 style="color: #333; font-size: 18px; font-weight: 600; margin: 30px 0 15px;">Order Items</h3>
                  <table style="width: 100%; margin: 15px 0;">
                    ${itemsHtml}
                  </table>
                  <hr style="border: none; border-top: 1px solid #e6ebf1; margin: 20px 0;">
                  <div style="margin: 20px 0;">
                    <table style="width: 100%;">
                      <tr style="margin-bottom: 8px;">
                        <td><p style="font-size: 14px; color: #666; margin: 5px 0;">Subtotal:</p></td>
                        <td style="text-align: right;"><p style="font-size: 14px; color: #333; margin: 5px 0;">$${order.subtotal.toFixed(2)}</p></td>
                      </tr>
                      ${order.discount_amount > 0 ? `
                      <tr style="margin-bottom: 8px;">
                        <td><p style="font-size: 14px; color: #10b981; margin: 5px 0;">Discount:</p></td>
                        <td style="text-align: right;"><p style="font-size: 14px; color: #10b981; margin: 5px 0;">-$${order.discount_amount.toFixed(2)}</p></td>
                      </tr>
                      ` : ''}
                      <tr style="margin-bottom: 8px;">
                        <td><p style="font-size: 14px; color: #666; margin: 5px 0;">Shipping:</p></td>
                        <td style="text-align: right;"><p style="font-size: 14px; color: #333; margin: 5px 0;">$${order.shipping_cost.toFixed(2)}</p></td>
                      </tr>
                      <tr style="margin-bottom: 8px;">
                        <td><p style="font-size: 14px; color: #666; margin: 5px 0;">Tax:</p></td>
                        <td style="text-align: right;"><p style="font-size: 14px; color: #333; margin: 5px 0;">$${order.tax_amount.toFixed(2)}</p></td>
                      </tr>
                    </table>
                    <hr style="border: none; border-top: 1px solid #e6ebf1; margin: 20px 0;">
                    <table style="width: 100%;">
                      <tr>
                        <td><p style="font-size: 18px; font-weight: 700; color: #333; margin: 0;">Total:</p></td>
                        <td style="text-align: right;"><p style="font-size: 18px; font-weight: 700; color: #d4af37; margin: 0;">$${order.total_amount.toFixed(2)}</p></td>
                      </tr>
                    </table>
                  </div>
                  <h3 style="color: #333; font-size: 18px; font-weight: 600; margin: 30px 0 15px;">Shipping Address</h3>
                  <div style="background-color: #f8f9fa; border-radius: 8px; padding: 15px; margin: 15px 0;">
                    <p style="color: #333; font-size: 14px; line-height: 22px; margin: 5px 0;">${order.shipping_address_line1}</p>
                    ${order.shipping_address_line2 ? `<p style="color: #333; font-size: 14px; line-height: 22px; margin: 5px 0;">${order.shipping_address_line2}</p>` : ''}
                    <p style="color: #333; font-size: 14px; line-height: 22px; margin: 5px 0;">
                      ${order.shipping_city}, ${order.shipping_state} ${order.shipping_postal_code}
                    </p>
                    <p style="color: #333; font-size: 14px; line-height: 22px; margin: 5px 0;">${order.shipping_country}</p>
                  </div>
                  <div style="background-color: #dcfce7; border: 2px solid #10b981; border-radius: 8px; padding: 15px; margin: 20px 0;">
                    <p style="color: #065f46; font-size: 14px; line-height: 22px; margin: 0;">
                      💰 <strong>Payment on Delivery:</strong> Please keep exact change ready. Our delivery partner will collect $${order.total_amount.toFixed(2)} when your order arrives.
                    </p>
                  </div>
                </div>
                <div style="border-top: 1px solid #e6ebf1; padding: 20px 30px; text-align: center;">
                  <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                    Questions? Contact us at support@luxuriousstore.com
                  </p>
                  <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                    © ${new Date().getFullYear()} Luxurious Store. All rights reserved.
                  </p>
                </div>
              </div>
            </body>
          </html>
        `;

      } else if (validatedData.type === 'shipped') {
        // Check if user wants shipped emails
        if (prefs && !prefs.order_shipped) {
          console.log('User has disabled shipping notification emails');
          return new Response(
            JSON.stringify({ success: true, skipped: true, reason: 'User preferences' }),
            { 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              status: 200,
            }
          );
        }

        subject = `Your Order Has Shipped - ${order.order_number}`;
        
        const trackingNum = validatedData.tracking_number || order.tracking_number || 'N/A';
        const trackingLink = validatedData.tracking_url ? `<a href="${validatedData.tracking_url}" style="color: #667eea; text-decoration: underline;">Track your shipment</a>` : 'Tracking information will be available soon';
        
        html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
                <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 30px; text-align: center;">
                  <div style="font-size: 48px; margin: 0 0 10px;">📦</div>
                  <h1 style="color: #ffffff; font-size: 32px; font-weight: 700; margin: 0;">Your Order Has Shipped!</h1>
                  <p style="color: #d4af37; font-size: 14px; margin: 10px 0 0;">Luxurious Store</p>
                </div>
                <div style="padding: 30px;">
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">Hi ${userName},</p>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">
                    Great news! Your order <strong>${order.order_number}</strong> is on its way!
                  </p>
                  <div style="background-color: #f8f5e6; border: 2px solid #d4af37; border-radius: 8px; padding: 25px; margin: 25px 0; text-align: center;">
                    <p style="color: #333; font-size: 14px; margin: 0 0 10px;">Tracking Number</p>
                    <p style="color: #d4af37; font-size: 24px; font-weight: 700; margin: 0;">${trackingNum}</p>
                    <p style="color: #666; font-size: 14px; margin: 15px 0 0;">${trackingLink}</p>
                  </div>
                  <div style="background-color: #e8f4fd; border: 2px solid #3b82f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <p style="color: #1e40af; font-size: 14px; line-height: 24px; margin: 5px 0;">
                      <strong>Estimated Delivery:</strong> 3-7 business days
                    </p>
                    <p style="color: #1e40af; font-size: 14px; line-height: 24px; margin: 15px 0 5px;">
                      Your package will be delivered to the address you provided during checkout.
                    </p>
                  </div>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 25px 0 15px;">
                    Thank you for shopping with Luxurious Store!
                  </p>
                </div>
                <div style="border-top: 1px solid #e6ebf1; padding: 20px 30px; text-align: center;">
                  <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                    Questions? Contact us at support@luxuriousstore.com
                  </p>
                  <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                    © ${new Date().getFullYear()} Luxurious Store. All rights reserved.
                  </p>
                </div>
              </div>
            </body>
          </html>
        `;

      } else if (validatedData.type === 'delivered') {
        // Check if user wants delivered emails
        if (prefs && !prefs.order_delivered) {
          console.log('User has disabled delivery notification emails');
          return new Response(
            JSON.stringify({ success: true, skipped: true, reason: 'User preferences' }),
            { 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              status: 200,
            }
          );
        }

        subject = `Your Order Has Been Delivered - ${order.order_number}`;
        
        html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
                <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
                  <div style="font-size: 48px; margin: 0 0 10px;">✅</div>
                  <h1 style="color: #ffffff; font-size: 32px; font-weight: 700; margin: 0;">Order Delivered!</h1>
                  <p style="color: #dcfce7; font-size: 14px; margin: 10px 0 0;">Luxurious Store</p>
                </div>
                <div style="padding: 30px;">
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">Hi ${userName},</p>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">
                    Your order <strong>${order.order_number}</strong> has been successfully delivered!
                  </p>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 10px 0;">
                    We hope you love your new items! If you have any questions or concerns about your order, please don't hesitate to reach out.
                  </p>
                  <div style="background-color: #dcfce7; border: 2px solid #10b981; border-radius: 8px; padding: 25px; margin: 25px 0; text-align: center;">
                    <h2 style="color: #059669; font-size: 22px; font-weight: 700; margin: 0 0 15px;">How did we do?</h2>
                    <p style="color: #333; font-size: 16px; margin: 0 0 20px;">
                      Share your experience and help other shoppers!
                    </p>
                    <a href="${req.headers.get('origin')}/products" style="background-color: #d4af37; border-radius: 6px; color: #1a1a2e; font-size: 16px; font-weight: 600; text-decoration: none; display: inline-block; padding: 14px 40px;">
                      Leave a Review
                    </a>
                  </div>
                  <p style="color: #333; font-size: 16px; line-height: 26px; margin: 25px 0 15px;">
                    Thank you for choosing Luxurious Store. We look forward to serving you again!
                  </p>
                </div>
                <div style="border-top: 1px solid #e6ebf1; padding: 20px 30px; text-align: center;">
                  <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                    Questions? Contact us at support@luxuriousstore.com
                  </p>
                  <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
                    © ${new Date().getFullYear()} Luxurious Store. All rights reserved.
                  </p>
                </div>
              </div>
            </body>
          </html>
        `;
      }
    }

    // Handle job application notifications to admins
    if (validatedData.type === 'job_application' && validatedData.adminEmails) {
      subject = `New Job Application: ${validatedData.jobTitle}`;
      
      for (const adminEmail of validatedData.adminEmails) {
        html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                <div style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 30px; text-align: center;">
                  <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 0;">🎯 New Job Application</h1>
                </div>
                <div style="padding: 30px;">
                  <p style="color: #333; font-size: 16px; line-height: 24px; margin-bottom: 20px;">
                    A new application has been submitted for <strong>${validatedData.jobTitle}</strong>
                  </p>
                  <div style="background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 15px; margin: 20px 0; border-radius: 4px;">
                    <p style="margin: 8px 0; color: #334155;"><strong>Applicant:</strong> ${validatedData.applicantName}</p>
                    <p style="margin: 8px 0; color: #334155;"><strong>Email:</strong> ${validatedData.applicantEmail}</p>
                    <p style="margin: 8px 0; color: #334155;"><strong>Application ID:</strong> ${validatedData.applicationId}</p>
                  </div>
                  <p style="color: #64748b; font-size: 14px; line-height: 20px; margin-top: 20px;">
                    Please review the application in your admin dashboard.
                  </p>
                </div>
                <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
                  <p style="color: #64748b; font-size: 12px; margin: 0;">
                    © ${new Date().getFullYear()} Thread Boutique Admin Portal
                  </p>
                </div>
              </div>
            </body>
          </html>
        `;
        
        try {
          await resend.emails.send({
            from: 'Luxurious Store Admin <onboarding@resend.dev>',
            to: [adminEmail],
            subject,
            html,
          });
          console.log(`Admin notification sent to: ${adminEmail}`);
        } catch (emailError) {
          console.error(`Failed to send to ${adminEmail}:`, emailError);
        }
      }
      
      return new Response(
        JSON.stringify({ success: true, sent: validatedData.adminEmails.length }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    }

    // Handle admin order notifications
    if (validatedData.type === 'admin_order_notification' && validatedData.adminEmails) {
      subject = `New Order: ${validatedData.orderNumber}`;
      
      for (const adminEmail of validatedData.adminEmails) {
        html = `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Ubuntu, sans-serif; background-color: #f6f9fc; margin: 0; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
                  <h1 style="color: #ffffff; font-size: 24px; font-weight: 700; margin: 0;">🛍️ New Order Received</h1>
                </div>
                <div style="padding: 30px;">
                  <p style="color: #333; font-size: 16px; line-height: 24px; margin-bottom: 20px;">
                    A new order has been placed!
                  </p>
                  <div style="background-color: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; border-radius: 4px;">
                    <p style="margin: 8px 0; color: #334155;"><strong>Order Number:</strong> ${validatedData.orderNumber}</p>
                    <p style="margin: 8px 0; color: #334155;"><strong>Amount:</strong> $${validatedData.orderAmount?.toFixed(2)}</p>
                    <p style="margin: 8px 0; color: #334155;"><strong>Customer:</strong> ${validatedData.customerEmail}</p>
                  </div>
                  <p style="color: #64748b; font-size: 14px; line-height: 20px; margin-top: 20px;">
                    View the full order details in your admin dashboard.
                  </p>
                </div>
                <div style="background-color: #f0fdf4; padding: 20px; text-align: center; border-top: 1px solid #d1fae5;">
                  <p style="color: #64748b; font-size: 12px; margin: 0;">
                    © ${new Date().getFullYear()} Thread Boutique Admin Portal
                  </p>
                </div>
              </div>
            </body>
          </html>
        `;
        
        try {
          await resend.emails.send({
            from: 'Luxurious Store Admin <onboarding@resend.dev>',
            to: [adminEmail],
            subject,
            html,
          });
          console.log(`Admin order notification sent to: ${adminEmail}`);
        } catch (emailError) {
          console.error(`Failed to send to ${adminEmail}:`, emailError);
        }
      }
      
      return new Response(
        JSON.stringify({ success: true, sent: validatedData.adminEmails.length }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    }

    // Send email
    console.log('Attempting to send email to:', toEmail);
    console.log('Email subject:', subject);
    
    const emailResponse = await resend.emails.send({
      from: 'Luxurious Store <onboarding@resend.dev>',
      to: [toEmail],
      subject,
      html,
    });

    console.log('Email sent successfully:', emailResponse);
    
    if (emailResponse.error) {
      console.error('Resend API error:', emailResponse.error);
      throw new Error(`Failed to send email: ${JSON.stringify(emailResponse.error)}`);
    }

    return new Response(
      JSON.stringify({ success: true, id: emailResponse.data?.id }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error: any) {
    console.error('Email send error:', error);

    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({ error: 'Validation error', details: error.errors }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
