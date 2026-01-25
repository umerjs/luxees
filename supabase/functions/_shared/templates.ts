import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

// Default email wrapper template
const defaultWrapper = (content: string, year: number) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Luxee Store</title>
</head>
<body style="font-family: Georgia, 'Times New Roman', serif; line-height: 1.6; color: #1a1a2e; margin: 0; padding: 0; background-color: #f8f6f3;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 40px 30px; text-align: center;">
      <h1 style="color: #d4af37; margin: 0; font-size: 28px; font-weight: 600; letter-spacing: 3px;">LUXEE</h1>
      <p style="color: rgba(255,255,255,0.8); margin: 10px 0 0; font-size: 12px; letter-spacing: 1px;">PREMIUM FASHION</p>
    </div>
    
    <!-- Content -->
    <div style="padding: 40px 30px;">
      ${content}
    </div>
    
    <!-- Footer -->
    <div style="padding: 30px; text-align: center; background-color: #f8f6f3; border-top: 1px solid #e8e4de;">
      <p style="color: #d4af37; font-size: 14px; letter-spacing: 2px; margin: 0 0 15px;">LUXEE STORE</p>
      <p style="color: #6a6a7a; font-size: 12px; margin: 0 0 10px;">Premium Fashion & Lifestyle</p>
      <p style="color: #6a6a7a; font-size: 11px; margin: 0;">© ${year} Luxee Store. All rights reserved.</p>
      <div style="margin-top: 20px;">
        <a href="https://luxee-store.vercel.app/unsubscribe" style="color: #6a6a7a; font-size: 11px; text-decoration: underline;">Unsubscribe</a>
      </div>
    </div>
  </div>
</body>
</html>
`;

// Fallback templates if database templates don't exist
const fallbackTemplates: Record<string, { subject: string; body: string }> = {
  "Welcome Email": {
    subject: "Welcome to Luxee Store, {{userName}}!",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">Welcome, {{userName}}!</h2>
      <p style="color: #4a4a5a; line-height: 1.7;">Thank you for joining the Luxee family. We're thrilled to have you with us.</p>
      <p style="color: #4a4a5a; line-height: 1.7;">As a valued member, you'll be the first to know about our exclusive collections, special offers, and style inspirations.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://luxee-store.vercel.app/products" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">Start Shopping</a>
      </div>
    `
  },
  "Order Confirmation": {
    subject: "Order Confirmed - #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">Thank you for your order, {{userName}}!</h2>
      <p style="color: #4a4a5a;">Your order <strong>#{{orderNumber}}</strong> has been confirmed.</p>
      <div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37; border-radius: 0 8px 8px 0;">
        <table style="width: 100%; border-collapse: collapse;">{{itemsList}}</table>
        <hr style="border: none; border-top: 1px solid #e8e4de; margin: 15px 0;">
        <p style="text-align: right; font-size: 18px; margin: 0;"><strong>Total: {{orderAmount}}</strong></p>
      </div>
      <p style="color: #4a4a5a;">We'll send you another email when your order ships.</p>
    `
  },
  "Order Shipped": {
    subject: "Your Order Has Shipped! - #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">Great news, {{userName}}!</h2>
      <p style="color: #4a4a5a;">Your order <strong>#{{orderNumber}}</strong> is on its way.</p>
      <div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37; border-radius: 0 8px 8px 0;">
        <p style="margin: 0;"><strong>Tracking Number:</strong> {{trackingNumber}}</p>
      </div>
      <div style="text-align: center; margin: 30px 0;">
        <a href="{{trackingUrl}}" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">Track Your Order</a>
      </div>
    `
  },
  "Order Delivered": {
    subject: "Your Order Has Been Delivered! - #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">Your order has arrived, {{userName}}!</h2>
      <p style="color: #4a4a5a;">Order <strong>#{{orderNumber}}</strong> has been delivered.</p>
      <p style="color: #4a4a5a;">We hope you love your new items! If you have any questions or concerns, please don't hesitate to contact us.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://luxee-store.vercel.app/orders" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">Leave a Review</a>
      </div>
    `
  },
  "Job Application Received": {
    subject: "New Job Application: {{jobTitle}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">New Job Application</h2>
      <div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37; border-radius: 0 8px 8px 0;">
        <p style="margin: 5px 0;"><strong>Position:</strong> {{jobTitle}}</p>
        <p style="margin: 5px 0;"><strong>Applicant:</strong> {{applicantName}}</p>
        <p style="margin: 5px 0;"><strong>Email:</strong> {{applicantEmail}}</p>
        <p style="margin: 5px 0;"><strong>Application ID:</strong> {{applicationId}}</p>
      </div>
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://luxee-store.vercel.app/admin/job-applications" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">View Application</a>
      </div>
    `
  },
  "Admin Order Notification": {
    subject: "New Order Received - #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">New Order Received!</h2>
      <div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37; border-radius: 0 8px 8px 0;">
        <p style="margin: 5px 0;"><strong>Order Number:</strong> #{{orderNumber}}</p>
        <p style="margin: 5px 0;"><strong>Amount:</strong> {{orderAmount}}</p>
        <p style="margin: 5px 0;"><strong>Customer:</strong> {{customerEmail}}</p>
      </div>
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://luxee-store.vercel.app/admin/orders" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">View Order</a>
      </div>
    `
  },
  "Verification Code": {
    subject: "Your Verification Code - Luxee Store",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">Email Verification</h2>
      <p style="color: #4a4a5a; line-height: 1.7;">Use the following code to verify your email address:</p>
      <div style="background: #f8f6f3; padding: 30px; margin: 25px 0; text-align: center; border-radius: 8px; border: 2px solid #d4af37;">
        <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #d4af37; margin: 0;">{{code}}</p>
      </div>
      <p style="color: #4a4a5a; line-height: 1.7;">This code will expire in 10 minutes.</p>
      <p style="color: #6a6a7a; font-size: 14px; line-height: 1.7; margin-top: 20px;">If you didn't request this code, you can safely ignore this email.</p>
    `
  },
  "Newsletter Welcome": {
    subject: "Welcome to the Luxee Newsletter! 🎉",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px;">Welcome to Our VIP List!</h2>
      <p style="color: #4a4a5a; line-height: 1.7;">Thank you for subscribing to the Luxee Store newsletter. You're now part of our exclusive community!</p>
      <div style="background: #f8f6f3; padding: 20px; margin: 20px 0; border-left: 4px solid #d4af37; border-radius: 0 8px 8px 0;">
        <p style="color: #4a4a5a; margin: 8px 0;">✨ Early access to new collections</p>
        <p style="color: #4a4a5a; margin: 8px 0;">💰 Exclusive discounts and offers</p>
        <p style="color: #4a4a5a; margin: 8px 0;">🎁 Special member-only promotions</p>
        <p style="color: #4a4a5a; margin: 8px 0;">📬 Style tips and fashion updates</p>
      </div>
      <div style="text-align: center; margin: 30px 0;">
        <a href="https://luxee-store.vercel.app/products" style="background: #d4af37; color: #1a1a2e; padding: 15px 40px; text-decoration: none; font-weight: bold; border-radius: 4px; display: inline-block;">Start Shopping</a>
      </div>
    `
  }
};

export async function renderEmail(
  supabaseClient: SupabaseClient,
  templateName: string,
  variables: Record<string, string | number | undefined>
): Promise<{ subject: string; html: string }> {
  console.log(`Rendering email for template: ${templateName}`);

  // Try to fetch the template from database
  const { data: template, error: templateError } = await supabaseClient
    .from("email_templates")
    .select("subject, body")
    .eq("name", templateName)
    .maybeSingle();

  let subject: string;
  let body: string;

  if (templateError || !template) {
    console.warn(`Template "${templateName}" not found in database, using fallback`);

    // Use fallback template
    const fallback = fallbackTemplates[templateName];
    if (!fallback) {
      throw new Error(`Email template "${templateName}" not found and no fallback available.`);
    }

    subject = fallback.subject;
    body = fallback.body;
  } else {
    subject = template.subject;
    body = template.body;
  }

  // Prepare variables (add global ones)
  const allVariables: Record<string, string> = {
    year: new Date().getFullYear().toString(),
    company_name: "Luxee Store",
  };

  // Convert all variables to strings
  Object.entries(variables).forEach(([key, value]) => {
    allVariables[key] = value?.toString() || "";
  });

  // Substitute variables in subject and body
  Object.entries(allVariables).forEach(([key, value]) => {
    const placeholder = new RegExp(`{{${key}}}`, "g");
    subject = subject.replace(placeholder, value);
    body = body.replace(placeholder, value);
  });

  // Wrap body in default template
  const html = defaultWrapper(body, new Date().getFullYear());

  return { subject, html };
}

// Helper function to render a simple email without template
export function renderSimpleEmail(
  subject: string,
  message: string
): string {
  const year = new Date().getFullYear();
  const body = `<div style="white-space: pre-wrap; color: #4a4a5a; line-height: 1.7;">${message}</div>`;
  return defaultWrapper(body, year);
}
