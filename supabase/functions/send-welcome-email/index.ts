import { serve } from "std/http/server.ts";
import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";
import { renderEmail, getSenderInfo } from "../_shared/templates.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("send-welcome-email");

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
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

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: WelcomeEmailRequest = await req.json();
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    let userEmail: string;
    let userName: string;

    if (payload.record) {
      userEmail = payload.record.email;
      userName = payload.record.full_name || "Customer";
    } else if (payload.email) {
      userEmail = payload.email;
      userName = payload.fullName || "Customer";
    } else if (payload.userId) {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", payload.userId)
        .single();

      if (error || !profile) {
        throw new Error(
          `Failed to fetch user profile: ${error?.message || "User not found"}`,
        );
      }

      userEmail = profile.email;
      userName = profile.full_name || "Customer";
    } else {
      throw new Error("Missing required parameters: userId, email, or record");
    }

    log.info(`Sending elevated welcome email to: ${userEmail}`);

    const { subject, html } = await renderEmail(supabase, "Welcome Email", {
      userName,
      email: userEmail,
    });

    const { storeName, senderEmail } = await getSenderInfo(supabase);

    const emailResponse = await resend.emails.send({
      from: `${storeName} <${senderEmail}>`,
      to: [userEmail],
      subject,
      html,
    });

    if (emailResponse.error)
      throw new Error(JSON.stringify(emailResponse.error));

    log.info("Welcome email sent successfully", { response: emailResponse });

    return new Response(
      JSON.stringify({ success: true, emailId: emailResponse.data?.id }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  } catch (error: any) {
    log.error("Error sending welcome email:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
