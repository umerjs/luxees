import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { z } from "zod";
import { getCorsHeaders } from "../_shared/cors.ts";
import { renderSimpleEmail } from "../_shared/templates.ts";
import { uuidSchema } from "../_shared/schemas.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("send-bulk-email");

// Environment Variables
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!RESEND_API_KEY) throw new Error("RESEND_API_KEY not set");
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY)
  throw new Error("Supabase env vars missing");

const resend = new Resend(RESEND_API_KEY);
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Validation Schema
const BulkEmailRequestSchema = z.object({
  subject: z.string().min(1).max(200),
  message: z.string().min(1).max(10000),
  templateId: uuidSchema("Invalid template ID").optional(),
});

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let campaignId: string | null = null;

  try {
    // Verify admin authentication
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const token = authHeader.substring(7);
    if (!token || token.length < 10) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser(token);
    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    // Check if user is admin
    const { data: roleData, error: roleError } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError || !roleData) {
      throw new Error("Unauthorized: Admin access required");
    }

    const body = await req.json();
    const validatedData = BulkEmailRequestSchema.parse(body);

    log.info("Processing bulk email campaign", {
      subject: validatedData.subject,
    });

    // Fetch all subscribed newsletter subscribers
    const { data: subscribers, error: subscribersError } = await supabaseClient
      .from("newsletter_subscribers")
      .select("email")
      .eq("subscribed", true);

    if (subscribersError) {
      log.error("Error fetching subscribers", subscribersError);
      throw new Error("Failed to fetch subscribers");
    }

    if (!subscribers || subscribers.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          sent_count: 0,
          message: "No subscribers found",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        },
      );
    }

    // Create campaign record
    const { data: campaign, error: campaignError } = await supabaseClient
      .from("email_campaigns")
      .insert({
        subject: validatedData.subject,
        message: validatedData.message,
        template_id: validatedData.templateId || null,
        recipient_count: subscribers.length,
        status: "sending",
        sent_by: user.id,
      })
      .select("id")
      .single();

    if (campaignError) {
      log.error("Error creating campaign", campaignError);
    } else {
      campaignId = campaign.id;
    }

    log.info(`Sending campaign to ${subscribers.length} subscribers`);

    // Fetch store name for sender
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

    // Generate email HTML
    const emailHtml = await renderSimpleEmail(
      supabaseClient,
      validatedData.subject,
      validatedData.message,
    );

    // Split into batches of 50 (Resend limit)
    const emailList = subscribers.map((s: { email: string }) => s.email);
    const batchSize = 50;
    const batches = [];
    for (let i = 0; i < emailList.length; i += batchSize) {
      batches.push(emailList.slice(i, i + batchSize));
    }

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const batch of batches) {
      try {
        const emailResponse = await resend.emails.send({
          from: `${storeName} <${senderEmail}>`,
          to: batch,
          subject: validatedData.subject,
          html: emailHtml,
        });

        if (emailResponse.error) {
          log.error("Batch send error", emailResponse.error);
          errors.push(JSON.stringify(emailResponse.error));
          failedCount += batch.length;
        } else {
          sentCount += batch.length;
          log.info(`Batch sent successfully to ${batch.length} recipients`);
        }
      } catch (error) {
        log.error("Error sending batch", error);
        errors.push(error instanceof Error ? error.message : "Unknown error");
        failedCount += batch.length;
      }
    }

    // Update campaign record
    if (campaignId) {
      await supabaseClient
        .from("email_campaigns")
        .update({
          sent_count: sentCount,
          failed_count: failedCount,
          status:
            failedCount === 0
              ? "completed"
              : sentCount === 0
                ? "failed"
                : "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", campaignId);
    }

    log.info(
      `Campaign completed: ${sentCount}/${emailList.length} emails sent`,
    );

    return new Response(
      JSON.stringify({
        success: true,
        campaign_id: campaignId,
        sent_count: sentCount,
        failed_count: failedCount,
        total_subscribers: emailList.length,
        errors: errors.length > 0 ? errors : undefined,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error: unknown) {
    log.error("Bulk email error", error);

    // Update campaign as failed if it was created
    if (campaignId) {
      await supabaseClient
        .from("email_campaigns")
        .update({ status: "failed", completed_at: new Date().toISOString() })
        .eq("id", campaignId);
    }

    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({
          error: "Validation error",
          details: (error as InstanceType<typeof z.ZodError>).issues,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const errorMessage =
      error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: errorMessage.includes("Unauthorized") ? 403 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
