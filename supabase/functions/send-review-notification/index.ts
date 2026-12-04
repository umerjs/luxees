import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("send-review-notification");

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { reviewId, action, reason } = await req.json();

    if (!reviewId || !action) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Fetch review details with user and product info
    const { data: review, error: reviewError } = await supabaseClient
      .from("reviews")
      .select("*, profiles(email, full_name), products(name)")
      .eq("id", reviewId)
      .single();

    if (reviewError || !review) {
      return new Response(JSON.stringify({ error: "Review not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userEmail = review.profiles?.email;
    const userName = review.profiles?.full_name || "Customer";
    const productName = review.products?.name || "Product";

    if (!userEmail) {
      return new Response(JSON.stringify({ error: "User email not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prepare email content based on action
    let subject = "";
    let htmlContent = "";

    if (action === "approved") {
      subject = `Your review for ${productName} has been approved`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">Review Approved!</h1>
          </div>
          <div style="padding: 30px; background: #f9fafb;">
            <p style="font-size: 16px; color: #374151;">Hi ${userName},</p>
            <p style="font-size: 16px; color: #374151;">
              Great news! Your review for <strong>${productName}</strong> has been approved and is now live on our website.
            </p>
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
              <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Your Review:</strong></p>
              <p style="margin: 10px 0 0 0; color: #374151;">${review.review_text || "No text provided"}</p>
              <p style="margin: 10px 0 0 0; color: #f59e0b; font-size: 18px;">${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</p>
            </div>
            <p style="font-size: 16px; color: #374151;">
              Thank you for sharing your experience with us! Your feedback helps other customers make informed decisions.
            </p>
            <div style="text-align: center; margin-top: 30px;">
              <a href="${Deno.env.get("SITE_URL")}/products/${review.product_id}" 
                 style="background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Product
              </a>
            </div>
          </div>
          <div style="padding: 20px; text-align: center; color: #6b7280; font-size: 12px;">
            <p>© 2026 LUXE. All rights reserved.</p>
          </div>
        </div>
      `;
    } else if (action === "rejected") {
      subject = `Update on your review for ${productName}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">Review Update</h1>
          </div>
          <div style="padding: 30px; background: #f9fafb;">
            <p style="font-size: 16px; color: #374151;">Hi ${userName},</p>
            <p style="font-size: 16px; color: #374151;">
              Thank you for taking the time to review <strong>${productName}</strong>.
            </p>
            <p style="font-size: 16px; color: #374151;">
              Unfortunately, we were unable to approve your review at this time as it did not meet our community guidelines.
            </p>
            ${
              reason
                ? `
              <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ef4444;">
                <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Reason:</strong></p>
                <p style="margin: 10px 0 0 0; color: #374151;">${reason}</p>
              </div>
            `
                : ""
            }
            <p style="font-size: 16px; color: #374151;">
              We encourage you to submit a new review that follows our guidelines. We value your feedback and want to hear about your experience!
            </p>
            <div style="text-align: center; margin-top: 30px;">
              <a href="${Deno.env.get("SITE_URL")}/products/${review.product_id}" 
                 style="background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Submit New Review
              </a>
            </div>
          </div>
          <div style="padding: 20px; text-align: center; color: #6b7280; font-size: 12px;">
            <p>© 2026 LUXE. All rights reserved.</p>
          </div>
        </div>
      `;
    }

    // Send email via Resend
    if (RESEND_API_KEY) {
      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: "Luxee <noreply@luxe.com>",
          to: [userEmail],
          subject,
          html: htmlContent,
        }),
      });

      if (!emailResponse.ok) {
        log.error("Failed to send email", await emailResponse.text());
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    log.error("Error", error);
    const errorMessage =
      error instanceof Error ? error.message : "Internal Server Error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
