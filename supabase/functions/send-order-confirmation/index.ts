import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { renderEmail } from "../_shared/templates.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { validateAuth, checkAdminRole } from "../_shared/authHelper.ts";
import { uuidSchema } from "../_shared/schemas.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("send-order-confirmation");

// Environment Variables
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const INTERNAL_SECRET = Deno.env.get("INTERNAL_FUNCTION_SECRET");

if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY)
  throw new Error("Supabase env vars missing");

const resend = new Resend(RESEND_API_KEY);
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const getCorsHeadersForRequest = (origin: string | null) =>
  getCorsHeaders(origin);

const EmailRequestSchema = z.object({
  type: z.enum([
    "confirmation",
    "shipped",
    "delivered",
    "welcome",
    "job_application",
    "admin_order_notification",
    "return_approved",
    "return_rejected",
    "return_completed",
  ]),
  order_id: uuidSchema("Invalid order ID").optional(),
  user_id: uuidSchema("Invalid user ID").optional(),
  tracking_number: z.string().optional(),
  tracking_url: z
    .union([z.string().url(), z.literal(""), z.undefined()])
    .optional(),
  applicationId: uuidSchema("Invalid application ID").optional(),
  jobTitle: z.string().optional(),
  applicantName: z.string().optional(),
  applicantEmail: z.string().email().optional(),
  adminEmails: z.array(z.string().email()).optional(),
  orderNumber: z.string().optional(),
  orderAmount: z.number().optional(),
  customerEmail: z.string().email().optional(),
  adminNotes: z.string().optional(),
  refundAmount: z.string().optional(),
});

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeadersForRequest(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Authentication Logic
  let isAuthorized = false;

  // 1. Check for Internal Secret (service-to-service)
  if (INTERNAL_SECRET) {
    const requestSecret = req.headers.get("x-internal-secret");
    if (requestSecret === INTERNAL_SECRET) {
      isAuthorized = true;
    }
  }

  // 2. If not authorized yet, check for Admin JWT
  if (!isAuthorized) {
    const authResult = await validateAuth(req);
    if (authResult.user) {
      const isAdmin = await checkAdminRole(authResult.user.id);
      if (isAdmin) {
        isAuthorized = true;
      }
    }
  }

  if (!isAuthorized) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const validatedData = EmailRequestSchema.parse(body);

    log.info("Processing email", validatedData);

    // Fetch store settings for sender info
    const { data: storeSettings } = await supabaseClient
      .from("store_settings")
      .select("key, value")
      .in("key", ["store_name", "sender_email"]);

    const settingsMap = (storeSettings || []).reduce((acc: any, s: any) => {
      acc[s.key] = s.value;
      return acc;
    }, {});

    const storeName = settingsMap.store_name || "Luxee Store";
    const senderEmail = settingsMap.sender_email || "onboarding@resend.dev";

    let subject = "";
    let html = "";
    let toEmail = "";

    if (validatedData.type === "welcome" && validatedData.user_id) {
      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("email, full_name")
        .eq("id", validatedData.user_id)
        .maybeSingle();

      if (profileError || !profile?.email)
        throw new Error("User profile not found");

      const { data: prefs } = await supabaseClient
        .from("notification_preferences")
        .select("marketing_emails")
        .eq("user_id", validatedData.user_id)
        .maybeSingle();

      if (prefs && !prefs.marketing_emails) {
        return new Response(JSON.stringify({ success: true, skipped: true }), {
          headers: corsHeaders,
        });
      }

      const { subject: s, html: h } = await renderEmail(
        supabaseClient,
        "Welcome Email",
        {
          userName: profile.full_name || "Customer",
        },
      );

      subject = s;
      html = h;
      toEmail = profile.email;
    } else if (validatedData.order_id) {
      const { data: order, error: orderError } = await supabaseClient
        .from("orders")
        .select("*")
        .eq("id", validatedData.order_id)
        .single();

      if (orderError || !order) throw new Error("Order not found");

      const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("email, full_name")
        .eq("id", order.user_id)
        .single();

      if (profileError || !profile?.email)
        throw new Error("User profile not found");

      toEmail = profile.email;
      const userName = profile.full_name || "Customer";

      if (validatedData.type === "confirmation") {
        const { data: orderItems, error: itemsError } = await supabaseClient
          .from("order_items")
          .select("product_name, quantity, price")
          .eq("order_id", validatedData.order_id);

        if (itemsError) throw new Error("Failed to fetch order items");

        const { data: prefs } = await supabaseClient
          .from("notification_preferences")
          .select("order_confirmation")
          .eq("user_id", order.user_id)
          .maybeSingle();

        if (prefs && !prefs.order_confirmation) {
          return new Response(
            JSON.stringify({ success: true, skipped: true }),
            { headers: corsHeaders },
          );
        }

        const itemsList = orderItems
          .map(
            (item: {
              product_name: string;
              quantity: number;
              price: number;
            }) => `
          <tr style="border-bottom: 1px solid #f2eee8;">
            <td style="padding: 15px 0; color: #1a1a2e; font-size: 14px;">${item.product_name} <span style="color: #8a8a9a; font-size: 12px; margin-left: 8px;">× ${item.quantity}</span></td>
            <td style="padding: 15px 0; text-align: right; color: #1a1a2e; font-weight: 600; font-size: 14px;">PKR ${(item.price * item.quantity).toFixed(0)}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f2eee8;">
            <td style="padding: 15px 0; color: #1a1a2e; font-size: 14px;">${item.product_name} <span style="color: #8a8a9a; font-size: 12px; margin-left: 8px;">× ${item.quantity}</span></td>
            <td style="padding: 15px 0; text-align: right; color: #1a1a2e; font-weight: 600; font-size: 14px;">PKR ${(item.price * item.quantity).toFixed(0)}</td>
          </tr>
        `,
          )
          .join("");

        const { subject: s, html: h } = await renderEmail(
          supabaseClient,
          "Order Confirmation",
          {
            userName: userName,
            orderNumber: order.order_number,
            orderAmount: `PKR ${order.total_amount?.toFixed(0)}`,
            itemsList: itemsList,
          },
        );
        subject = s;
        html = h;
      } else if (validatedData.type === "shipped") {
        const { data: prefs } = await supabaseClient
          .from("notification_preferences")
          .select("order_shipped")
          .eq("user_id", order.user_id)
          .maybeSingle();

        if (prefs && !prefs.order_shipped) {
          return new Response(
            JSON.stringify({ success: true, skipped: true }),
            { headers: corsHeaders },
          );
        }

        const trackingNumber =
          (validatedData.tracking_number?.trim() ||
            order.tracking_number?.trim()) ??
          "";

        const { subject: s, html: h } = await renderEmail(
          supabaseClient,
          "Order Shipped",
          {
            userName: userName,
            orderNumber: order.order_number,
            trackingNumber: trackingNumber || "Tracking number pending",
            trackingUrl: validatedData.tracking_url || "#",
          },
        );
        subject = s;
        html = h;
      } else if (validatedData.type === "delivered") {
        const { data: prefs } = await supabaseClient
          .from("notification_preferences")
          .select("order_delivered")
          .eq("user_id", order.user_id)
          .maybeSingle();

        if (prefs && !prefs.order_delivered) {
          return new Response(
            JSON.stringify({ success: true, skipped: true }),
            { headers: corsHeaders },
          );
        }

        const { subject: s, html: h } = await renderEmail(
          supabaseClient,
          "Order Delivered",
          {
            userName: userName,
            orderNumber: order.order_number,
            orderId: order.id,
          },
        );
        subject = s;
        html = h;
      } else if (validatedData.type === "return_approved") {
        const { subject: s, html: h } = await renderEmail(
          supabaseClient,
          "Return Approved",
          {
            userName: userName,
            orderNumber: order.order_number,
            adminNotes: validatedData.adminNotes || "None",
          },
        );
        subject = s;
        html = h;
      } else if (validatedData.type === "return_rejected") {
        const { subject: s, html: h } = await renderEmail(
          supabaseClient,
          "Return Rejected",
          {
            userName: userName,
            orderNumber: order.order_number,
            adminNotes: validatedData.adminNotes || "None",
          },
        );
        subject = s;
        html = h;
      } else if (validatedData.type === "return_completed") {
        const { subject: s, html: h } = await renderEmail(
          supabaseClient,
          "Return Completed",
          {
            userName: userName,
            orderNumber: order.order_number,
            refundAmount:
              validatedData.refundAmount ||
              `PKR ${order.total_amount?.toFixed(0)}`,
          },
        );
        subject = s;
        html = h;
      }
    } else if (
      validatedData.type === "job_application" &&
      validatedData.adminEmails
    ) {
      const { subject: s, html: h } = await renderEmail(
        supabaseClient,
        "Job Application Received",
        {
          jobTitle: validatedData.jobTitle || "Position",
          applicantName: validatedData.applicantName || "Applicant",
          applicantEmail: validatedData.applicantEmail || "N/A",
          applicationId: validatedData.applicationId || "N/A",
        },
      );

      for (const adminEmail of validatedData.adminEmails) {
        await resend.emails.send({
          from: `${storeName} Admin <${senderEmail}>`,
          to: [adminEmail],
          subject: s,
          html: h,
        });
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: corsHeaders,
      });
    } else if (
      validatedData.type === "admin_order_notification" &&
      validatedData.adminEmails
    ) {
      const { subject: s, html: h } = await renderEmail(
        supabaseClient,
        "Admin Order Notification",
        {
          orderNumber: validatedData.orderNumber || "N/A",
          orderAmount: `PKR ${validatedData.orderAmount?.toFixed(0)}`,
          customerEmail: validatedData.customerEmail || "N/A",
        },
      );

      for (const adminEmail of validatedData.adminEmails) {
        await resend.emails.send({
          from: `${storeName} Admin <${senderEmail}>`,
          to: [adminEmail],
          subject: s,
          html: h,
        });
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: corsHeaders,
      });
    }

    if (toEmail && subject && html) {
      const emailResponse = await resend.emails.send({
        from: `${storeName} <${senderEmail}>`,
        to: [toEmail],
        subject,
        html,
      });

      if (emailResponse.error)
        throw new Error(JSON.stringify(emailResponse.error));
      return new Response(
        JSON.stringify({ success: true, id: emailResponse.data?.id }),
        { headers: corsHeaders },
      );
    }

    return new Response(JSON.stringify({ error: "Unsupported request" }), {
      status: 400,
      headers: corsHeaders,
    });
  } catch (error: any) {
    log.error("Email error", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
