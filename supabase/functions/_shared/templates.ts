import { SupabaseClient } from "@supabase/supabase-js";
import { createLogger } from "./logger.ts";

const log = createLogger("templates");

// Default email wrapper template with a modern luxury touch
const defaultWrapper = (content: string, year: number, storeName: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap" rel="stylesheet">
  <title>${storeName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap');
    body {
      font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
  </style>
</head>
<body style="background-color: #fcfbf9; margin: 0; padding: 40px 10px;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.05); border: 1px solid #f2eee8;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 60px 40px; text-align: center;">
      <div style="display: inline-block; padding: 10px 20px; border: 1px solid rgba(212, 175, 55, 0.3); border-radius: 100px; margin-bottom: 20px;">
        <span style="color: #d4af37; font-size: 10px; font-weight: 600; letter-spacing: 4px; text-transform: uppercase;">Excellence Defined</span>
      </div>
      <h1 style="color: #ffffff; margin: 0; font-size: 36px; font-weight: 600; letter-spacing: 8px; text-transform: uppercase;">${storeName}</h1>
      <div style="width: 40px; height: 1px; background-color: #d4af37; margin: 20px auto;"></div>
    </div>
    
    <!-- Content Card -->
    <div style="padding: 50px 40px;">
      <div style="background-color: #ffffff;">
        ${content}
      </div>
    </div>
    
    <!-- Footer -->
    <div style="padding: 40px; text-align: center; background-color: #faf9f7; border-top: 1px solid #f2eee8;">
      <h2 style="color: #1a1a2e; font-size: 16px; font-weight: 600; letter-spacing: 3px; margin: 0 0 10px; text-transform: uppercase;">${storeName}</h2>
      <p style="color: #8a8a9a; font-size: 13px; font-weight: 300; margin: 0 0 25px; line-height: 1.6;">Where luxury meets your lifestyle. Every piece curated for the extraordinary.</p>
      
      <div style="margin-bottom: 25px;">
        <a href="#" style="color: #1a1a2e; text-decoration: none; margin: 0 10px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Shop</a>
        <a href="#" style="color: #1a1a2e; text-decoration: none; margin: 0 10px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Collection</a>
        <a href="#" style="color: #1a1a2e; text-decoration: none; margin: 0 10px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Support</a>
      </div>

      <div style="border-top: 1px solid #eceae4; padding-top: 25px;">
        <p style="color: #b5b5c0; font-size: 11px; margin: 0; font-weight: 400; letter-spacing: 0.5px;">&copy; ${year} ${storeName}. Designed for the discerning individual.</p>
        <div style="margin-top: 15px;">
          <a href="/unsubscribe" style="color: #9a9ab0; font-size: 11px; text-decoration: underline;">Preference Center</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
`;

// Updated fallback templates with elevated copy
const fallbackTemplates: Record<string, { subject: string; body: string }> = {
  "Welcome Email": {
    subject: "Welcome to {{company_name}}, {{userName}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 24px; font-size: 24px; font-weight: 600; line-height: 1.3;">A Great Journey Begins Here.</h2>
      <p style="color: #4a4a5a; font-size: 16px; line-height: 1.8; margin-bottom: 30px;">Hi {{userName}}, it's a pleasure to have you with us. You've just stepped into a world where premium quality and impeccable style are the standard.</p>
      <div style="background-color: #faf9f7; border-radius: 16px; padding: 30px; margin-bottom: 40px; border: 1px solid #f2eee8;">
        <h3 style="color: #1a1a2e; font-size: 14px; margin: 0 0 15px; text-transform: uppercase; letter-spacing: 1px;">Your Membership Benefits</h3>
        <ul style="padding: 0; margin: 0; list-style: none;">
          <li style="margin-bottom: 12px; color: #6a6a7a; font-size: 14px;">• Priority access to seasonal drops</li>
          <li style="margin-bottom: 12px; color: #6a6a7a; font-size: 14px;">• Invitations to boutique events</li>
          <li style="margin-bottom: 0; color: #6a6a7a; font-size: 14px;">• Dedicated style consultation</li>
        </ul>
      </div>
      <div style="text-align: center;">
        <a href="/products" style="background-color: #1a1a2e; color: #ffffff; padding: 18px 45px; text-decoration: none; font-weight: 600; font-size: 14px; border-radius: 12px; display: inline-block; letter-spacing: 1px; text-transform: uppercase;">Explore Collection</a>
      </div>
    `,
  },
  "Order Confirmation": {
    subject: "Order Confirmation: #{{orderNumber}} - {{company_name}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Thank you for your acquisition.</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">We have received your order <strong>#{{orderNumber}}</strong>. Our artisans are now preparing your selection with the utmost care.</p>
      <div style="margin: 35px 0; border: 1px solid #f2eee8; border-radius: 16px; overflow: hidden;">
        <div style="background-color: #faf9f7; padding: 20px; border-bottom: 1px solid #f2eee8;">
          <span style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #1a1a2e;">Your Selection</span>
        </div>
        <div style="padding: 20px;">
          <table style="width: 100%; border-collapse: collapse;">{{itemsList}}</table>
          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px dashed #eceae4; text-align: right;">
            <p style="margin: 0; color: #8a8a9a; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Total Investment</p>
            <p style="margin: 5px 0 0; color: #1a1a2e; font-size: 24px; font-weight: 600;">{{orderAmount}}</p>
          </div>
        </div>
      </div>
      <p style="color: #6a6a7a; font-size: 14px; text-align: center;">A notification will be sent immediately upon shipment.</p>
    `,
  },
  "Order Shipped": {
    subject: "Your {{company_name}} Selection is on its Way: #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Your selection has been dispatched.</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">Hi {{userName}}, we are pleased to inform you that your order <strong>#{{orderNumber}}</strong> is now in transit.</p>
      
      <div style="margin: 35px 0; border: 1px solid #f2eee8; border-radius: 16px; overflow: hidden; background-color: #faf9f7;">
        <div style="padding: 30px; text-align: center;">
          <p style="margin: 0; color: #8a8a9a; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px;">Tracking Number</p>
          <p style="margin: 0; color: #1a1a2e; font-size: 20px; font-weight: 600; font-family: monospace;">{{trackingNumber}}</p>
          
          <div style="margin-top: 25px;">
            <a href="{{trackingUrl}}" style="background-color: #1a1a2e; color: #ffffff; padding: 15px 35px; text-decoration: none; font-weight: 600; font-size: 13px; border-radius: 10px; display: inline-block; letter-spacing: 2px; text-transform: uppercase;">Track Shipment</a>
          </div>
        </div>
      </div>
      
      <p style="color: #6a6a7a; font-size: 14px; line-height: 1.6;">Our carrier will deliver your package to your specified address. Please ensure someone is available to receive this exceptional delivery.</p>
    `,
  },
  "Order Delivered": {
    subject: "Delivered: Your {{company_name}} Order #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Your delivery is complete.</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">Hi {{userName}}, your order <strong>#{{orderNumber}}</strong> has been successfully delivered. We hope your new acquisition brings you immense satisfaction.</p>
      
      <div style="margin: 35px 0; padding: 30px; border-radius: 16px; background-color: #faf9f7; border: 1px solid #f2eee8; text-align: center;">
        <p style="margin: 0; color: #1a1a2e; font-size: 16px; font-weight: 600;">Share Your Experience</p>
        <p style="margin: 10px 0 20px; color: #8a8a9a; font-size: 14px;">We invite you to share your thoughts on your recent selection.</p>
        <a href="/account/orders/{{orderId}}" style="border: 1.5px solid #1a1a2e; color: #1a1a2e; padding: 12px 25px; text-decoration: none; font-weight: 600; font-size: 12px; border-radius: 8px; display: inline-block; letter-spacing: 1px; text-transform: uppercase;">Write a Review</a>
      </div>
      
      <p style="color: #6a6a7a; font-size: 14px;">Should you require any further assistance, our concierge team remains at your disposal.</p>
    `,
  },
  "Verification Code": {
    subject: "Secure Access: {{code}}",
    body: `
      <div style="text-align: center;">
        <h2 style="color: #1a1a2e; margin: 0 0 10px; font-size: 22px;">Security Verification</h2>
        <p style="color: #6a6a7a; font-size: 14px; margin-bottom: 35px;">Enter the following code to continue to your {{company_name}} account.</p>
        
        <div style="background: linear-gradient(to right, #faf9f7, #ffffff, #faf9f7); padding: 40px; border-radius: 16px; border: 1px dashed #d4af37; margin: 0 auto 35px; display: inline-block; min-width: 250px;">
          <span style="font-size: 42px; font-weight: 600; letter-spacing: 12px; color: #1a1a2e; margin-left: 12px;">{{code}}</span>
        </div>
        
        <p style="color: #b5b5c0; font-size: 13px; line-height: 1.6;">This secure code is active for 10 minutes.<br>Please do not share this code with anyone including our staff.</p>
      </div>
    `,
  },
  "Newsletter Welcome": {
    subject: "{{company_name}}: Welcome Aboard",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px; text-align: center;">Welcome to the Inner Circle.</h2>
      <p style="color: #4a4a5a; line-height: 1.8; font-size: 16px; text-align: center; margin-bottom: 35px;">You've successfully subscribed to our digest. Prepare for a curated gallery of inspiration, craft, and exclusivity.</p>
      
      <div style="display: table; width: 100%; border-collapse: separate; border-spacing: 10px;">
        <div style="display: table-cell; width: 50%; background-color: #faf9f7; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #f2eee8;">
          <p style="font-size: 20px; margin: 0 0 10px;">✨</p>
          <p style="font-size: 14px; font-weight: 600; color: #1a1a2e; margin: 0;">New Releases</p>
          <p style="font-size: 12px; color: #8a8a9a; margin: 5px 0 0;">Pre-order access</p>
        </div>
        <div style="display: table-cell; width: 50%; background-color: #faf9f7; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #f2eee8;">
          <p style="font-size: 20px; margin: 0 0 10px;">💎</p>
          <p style="font-size: 14px; font-weight: 600; color: #1a1a2e; margin: 0;">Inner Circle</p>
          <p style="font-size: 12px; color: #8a8a9a; margin: 5px 0 0;">Exclusive events</p>
        </div>
      </div>
      
      <div style="margin-top: 40px; text-align: center;">
        <a href="/products" style="border: 1.5px solid #1a1a2e; color: #1a1a2e; padding: 15px 35px; text-decoration: none; font-weight: 600; font-size: 13px; border-radius: 10px; display: inline-block; letter-spacing: 2px; text-transform: uppercase;">View Recent Drops</a>
      </div>
    `,
  },
  "Return Approved": {
    subject: "Return Request Approved: Order #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Your return request has been approved.</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">Hi {{userName}}, we've approved your return request for order <strong>#{{orderNumber}}</strong>.</p>
      <div style="background-color: #faf9f7; border-radius: 16px; padding: 30px; margin: 30px 0; border: 1px solid #f2eee8;">
        <h3 style="color: #1a1a2e; font-size: 14px; margin: 0 0 15px; text-transform: uppercase; letter-spacing: 1px;">Next Steps</h3>
        <p style="color: #6a6a7a; font-size: 14px; line-height: 1.6;">Please ship the items back to us using the instructions provided. Once we receive and inspect the items, your refund will be processed.</p>
      </div>
      <p style="color: #8a8a9a; font-size: 14px; text-align: center;">Admin Notes: {{adminNotes}}</p>
    `,
  },
  "Return Rejected": {
    subject: "Update on Your Return Request: Order #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Update on your return request.</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">Hi {{userName}}, we've reviewed your return request for order <strong>#{{orderNumber}}</strong> and unfortunately, we are unable to approve it at this time.</p>
      <div style="background-color: #faf9f7; border-radius: 16px; padding: 30px; margin: 30px 0; border: 1px solid #f2eee8;">
        <h3 style="color: #1a1a2e; font-size: 14px; margin: 0 0 10px; text-transform: uppercase; letter-spacing: 1px;">Reason/Notes</h3>
        <p style="color: #6a6a7a; font-size: 14px; line-height: 1.6;">{{adminNotes}}</p>
      </div>
      <p style="color: #6a6a7a; font-size: 14px;">If you have any questions, please contact our support team.</p>
    `,
  },
  "Return Completed": {
    subject: "Refund Processed: Order #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">Your refund has been processed.</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">Hi {{userName}}, we've received your returned items and processed your refund for order <strong>#{{orderNumber}}</strong>.</p>
      <div style="background-color: #faf9f7; border-radius: 16px; padding: 30px; margin: 30px 0; border: 1px solid #f2eee8; text-align: center;">
        <p style="margin: 0; color: #8a8a9a; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Refund Amount</p>
        <p style="margin: 5px 0 0; color: #1a1a2e; font-size: 24px; font-weight: 600;">{{refundAmount}}</p>
      </div>
      <p style="color: #6a6a7a; font-size: 14px;">The funds should appear in your account within 5-10 business days depending on your bank.</p>
    `,
  },
  "Job Application Received": {
    subject: "New Application: {{jobTitle}} - {{applicantName}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">New Job Application</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">A new application has been received for the position of <strong>{{jobTitle}}</strong>.</p>
      
      <div style="margin: 35px 0; padding: 30px; border-radius: 16px; background-color: #faf9f7; border: 1px solid #f2eee8;">
        <p style="margin: 0 0 10px; color: #1a1a2e; font-size: 14px;"><strong>Applicant Name:</strong> {{applicantName}}</p>
        <p style="margin: 0 0 10px; color: #1a1a2e; font-size: 14px;"><strong>Email:</strong> {{applicantEmail}}</p>
        <p style="margin: 0; color: #1a1a2e; font-size: 14px;"><strong>Application ID:</strong> {{applicationId}}</p>
      </div>
      
      <p style="color: #6a6a7a; font-size: 14px;">Please review the application in the hiring portal.</p>
    `,
  },
  "Admin Order Notification": {
    subject: "New Order Received: #{{orderNumber}}",
    body: `
      <h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 24px;">New Order Notification</h2>
      <p style="color: #4a4a5a; line-height: 1.7; font-size: 16px;">A new order has been placed on the {{company_name}} Store.</p>
      
      <div style="margin: 35px 0; padding: 30px; border-radius: 16px; background-color: #faf9f7; border: 1px solid #f2eee8;">
        <p style="margin: 0 0 10px; color: #1a1a2e; font-size: 14px;"><strong>Order Number:</strong> #{{orderNumber}}</p>
        <p style="margin: 0 0 10px; color: #1a1a2e; font-size: 14px;"><strong>Total Amount:</strong> {{orderAmount}}</p>
        <p style="margin: 0; color: #1a1a2e; font-size: 14px;"><strong>Customer Email:</strong> {{customerEmail}}</p>
      </div>
      
      <p style="color: #6a6a7a; font-size: 14px;">Please process this order in the admin dashboard.</p>
    `,
  },
};

export async function getSenderInfo(supabaseClient: SupabaseClient) {
  const { data: storeSettings } = await supabaseClient
    .from("store_settings")
    .select("key, value")
    .in("key", ["store_name", "sender_email"]);

  const settingsMap = (storeSettings || []).reduce((acc: any, s: any) => {
    acc[s.key] = s.value;
    return acc;
  }, {});

  return {
    storeName: settingsMap.store_name || "Store",
    senderEmail:
      settingsMap.sender_email || Deno.env.get("RESEND_FALLBACK_FROM") || "",
  };
}

export async function renderEmail(
  supabaseClient: SupabaseClient,
  templateName: string,
  variables: Record<string, string | number | undefined>,
): Promise<{ subject: string; html: string }> {
  log.debug(`Rendering elevated email for template: ${templateName}`);

  const { data: template, error: templateError } = await supabaseClient
    .from("email_templates")
    .select("subject, body")
    .eq("name", templateName)
    .maybeSingle();

  let subject: string;
  let body: string;

  if (templateError || !template) {
    const fallback = fallbackTemplates[templateName];
    if (!fallback) {
      throw new Error(`Email template "${templateName}" not found.`);
    }
    subject = fallback.subject;
    body = fallback.body;
  } else {
    subject = template.subject;
    body = template.body;
  }

  // Fetch store name for branding
  const { storeName } = await getSenderInfo(supabaseClient);

  const allVariables: Record<string, string> = {
    year: new Date().getFullYear().toString(),
    company_name: storeName,
  };

  Object.entries(variables).forEach(([key, value]) => {
    allVariables[key] = value?.toString() || "";
  });

  Object.entries(allVariables).forEach(([key, value]) => {
    const placeholder = new RegExp(`{{${key}}}`, "g");
    subject = subject.replace(placeholder, value);
    body = body.replace(placeholder, value);
  });

  const html = defaultWrapper(body, new Date().getFullYear(), storeName);
  return { subject, html };
}

export async function renderSimpleEmail(
  supabaseClient: SupabaseClient,
  subject: string,
  message: string,
): Promise<string> {
  const { storeName } = await getSenderInfo(supabaseClient);
  const year = new Date().getFullYear();
  const body = `<h2 style="color: #1a1a2e; margin: 0 0 20px; font-size: 22px;">Message from ${storeName}</h2><p style="color: #4a4a5a; line-height: 1.8; font-size: 16px;">${message}</p>`;
  return defaultWrapper(body, year, storeName);
}
