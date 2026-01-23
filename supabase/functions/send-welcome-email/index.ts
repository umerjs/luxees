import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WelcomeEmailRequest {
  userId?: string;
  email?: string;
  fullName?: string;
  record?: {
    id: string;
    email: string;
    full_name?: string;
  };
}

// Generate welcome email HTML inline
function generateWelcomeEmailHtml(userName: string, userEmail: string, shopUrl: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Luxurious Store</title>
</head>
<body style="background-color: #f6f9fc; font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Ubuntu,sans-serif; margin: 0; padding: 20px;">
  <div style="background-color: #ffffff; margin: 0 auto; padding: 20px 0 48px; margin-bottom: 64px; max-width: 600px; border-radius: 12px;">
    
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 40px 30px; text-align: center; border-radius: 12px 12px 0 0; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
      <p style="font-size: 48px; margin: 0 0 10px;">👋</p>
      <h1 style="color: #d4af37; font-size: 28px; font-weight: 700; margin: 0; padding: 0;">Welcome to Luxurious Store!</h1>
    </div>
    
    <!-- Content -->
    <div style="padding: 30px;">
      <p style="color: #333; font-size: 16px; line-height: 26px; margin: 15px 0;">Hi ${userName}! 🤗</p>
      <p style="color: #333; font-size: 16px; line-height: 26px; margin: 15px 0;">
        Welcome to the Luxurious Store family! We're absolutely over the moon to have
        you here! 🌟 Get ready for a fashion journey filled with style, comfort, and
        lots of joy!
      </p>

      <!-- Highlight Box -->
      <div style="background-color: #f8f5e6; border: 3px solid #d4af37; border-radius: 12px; padding: 25px; margin: 25px 0; text-align: center;">
        <h2 style="color: #7c6412; font-size: 22px; font-weight: 700; margin: 0 0 15px; text-align: center;">Your Fashion Adventure Starts Now! 🎊</h2>
        <p style="color: #7c6412; font-size: 16px; line-height: 28px; margin: 0; text-align: left; font-weight: 500;">
          🛍️ Explore gorgeous collections curated just for you<br />
          💰 Shop worry-free with Cash on Delivery<br />
          🚚 Choose between Standard (7 days) or Express (3 days) delivery<br />
          ⭐ Access exclusive member-only surprises<br />
          💝 Feel amazing in every piece you wear
        </p>
      </div>

      <!-- Delivery Info Box -->
      <div style="background-color: #e8f4fd; border: 2px solid #3b82f6; border-radius: 12px; padding: 25px; margin: 25px 0;">
        <h3 style="color: #333; font-size: 18px; font-weight: 600; margin: 0 0 15px;">🚚 Delivery Options</h3>
        <p style="color: #1e40af; font-size: 14px; line-height: 24px; margin: 8px 0;">
          <strong>Standard Delivery:</strong> 5-7 business days - $5.99
        </p>
        <p style="color: #1e40af; font-size: 14px; line-height: 24px; margin: 8px 0;">
          <strong>Express Delivery:</strong> 2-3 business days - $14.99
        </p>
        <p style="color: #1e40af; font-size: 14px; line-height: 24px; margin: 8px 0;">
          FREE shipping on orders over $100! 🎉
        </p>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center; margin: 30px 0;">
        <a href="${shopUrl}" style="background-color: #d4af37; border-radius: 8px; color: #1a1a2e; font-size: 16px; font-weight: 600; text-decoration: none; text-align: center; display: inline-block; padding: 16px 50px; box-shadow: 0 4px 6px rgba(212, 175, 55, 0.3);">
          Start Shopping
        </a>
      </div>

      <hr style="border-color: #e6ebf1; margin: 30px 0; border-style: solid; border-width: 1px 0 0 0;" />

      <!-- Tips Box -->
      <div style="background-color: #f8f9fa; border-radius: 12px; padding: 25px; margin: 20px 0; border: 2px solid #e6ebf1;">
        <h3 style="color: #333; font-size: 18px; font-weight: 600; margin: 0 0 15px;">Quick Tips to Get Started! 💡</h3>
        <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
          💖 <strong>Build your wishlist:</strong> Save pieces that catch your eye - they're waiting for you!
        </p>
        <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
          📦 <strong>Track with ease:</strong> Watch your orders come to life in your personal dashboard
        </p>
        <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
          🔒 <strong>Shop safely:</strong> Your info is protected like treasure - we've got you covered!
        </p>
        <p style="color: #666; font-size: 14px; line-height: 24px; margin: 8px 0;">
          ✨ <strong>Stay inspired:</strong> Check back often for fresh arrivals and styling ideas
        </p>
      </div>

      <p style="color: #333; font-size: 16px; line-height: 26px; margin: 15px 0;">
        Got questions? Feeling curious? We're all ears! 👂 Drop us a line at
        support@luxuriousstore.com - we LOVE chatting with you!
      </p>

      <p style="color: #333; font-size: 16px; line-height: 26px; margin: 25px 0 15px; font-style: italic;">
        Here's to looking fabulous! 🎉<br />
        With love & style,<br />
        Your Friends at Luxurious Store 💕
      </p>
    </div>

    <!-- Footer -->
    <div style="border-top: 1px solid #e6ebf1; padding: 20px 30px; text-align: center;">
      <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
        You're receiving this warm welcome because you joined our family at Luxurious Store using ${userEmail} 💌
      </p>
      <p style="color: #8898aa; font-size: 12px; line-height: 16px; margin: 5px 0;">
        Made with love 💕 © ${new Date().getFullYear()} Luxurious Store. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>`;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: WelcomeEmailRequest = await req.json();
    
    let userEmail: string;
    let userName: string;
    
    if (payload.record) {
      userEmail = payload.record.email;
      userName = payload.record.full_name || "Customer";
    } else if (payload.email) {
      userEmail = payload.email;
      userName = payload.fullName || "Customer";
    } else if (payload.userId) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);
      
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", payload.userId)
        .single();
      
      if (error || !profile) {
        throw new Error(`Failed to fetch user profile: ${error?.message || "User not found"}`);
      }
      
      userEmail = profile.email;
      userName = profile.full_name || "Customer";
    } else {
      throw new Error("Missing required parameters: userId, email, or record");
    }

    console.log(`Sending welcome email to: ${userEmail}`);

    const emailHtml = generateWelcomeEmailHtml(
      userName,
      userEmail,
      "https://luxees.lovable.app/products"
    );

    const emailResponse = await resend.emails.send({
      from: "Luxurious Store <onboarding@resend.dev>",
      to: [userEmail],
      subject: "Welcome to Luxurious Store! 🎉",
      html: emailHtml,
    });

    console.log("Welcome email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, emailId: emailResponse.data?.id }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error sending welcome email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
