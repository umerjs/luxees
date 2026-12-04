import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { withValidation } from "../_shared/withValidation.ts";
import { uuidSchema } from "../_shared/schemas.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("submit-job-application");

// Comprehensive validation schema
const jobApplicationSchema = z.object({
  jobPostingId: uuidSchema("Invalid job posting ID").optional().nullable(),
  jobTitle: z.string().max(255).optional(),
  fullName: z
    .string()
    .trim()
    .min(1, { error: "Full name is required" })
    .max(255, { error: "Full name must be less than 255 characters" })
    .regex(/^[a-zA-Z\s'-]+$/, {
      error:
        "Full name can only contain letters, spaces, hyphens, and apostrophes",
    }),
  email: z
    .string()
    .trim()
    .min(1, { error: "Email is required" })
    .max(255, { error: "Email must be less than 255 characters" })
    .email({ error: "Invalid email address" })
    .toLowerCase(),
  phone: z
    .string()
    .trim()
    .max(20, { error: "Phone number must be less than 20 characters" })
    .regex(/^[+\d\s()-]*$/, { error: "Invalid phone number format" })
    .optional()
    .or(z.literal("")),
  coverLetter: z
    .string()
    .trim()
    .max(5000, { error: "Cover letter must be less than 5000 characters" })
    .optional()
    .or(z.literal("")),
  resumeFile: z.object({
    name: z.string().max(255, { error: "File name too long" }),
    type: z
      .string()
      .refine(
        (type: string) =>
          [
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          ].includes(type),
        { error: "Only PDF and Word documents are allowed" },
      ),
    data: z.string().min(1, { error: "File data is required" }),
  }),
  applicantId: uuidSchema("Invalid applicant ID").optional().nullable(),
});

// Generate device fingerprint for rate limiting
async function generateFingerprint(
  req: Request,
  ipAddress: string,
): Promise<string> {
  const userAgent = req.headers.get("user-agent") || "";
  const acceptLanguage = req.headers.get("accept-language") || "";
  const acceptEncoding = req.headers.get("accept-encoding") || "";

  const fingerprintString = `${ipAddress}-${userAgent}-${acceptLanguage}-${acceptEncoding}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(fingerprintString);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Rate limiting with fingerprint support
async function checkRateLimit(
  supabaseService: any,
  identifier: string,
  fingerprint: string,
  limit: number,
  windowMinutes: number,
) {
  const { data: identifierData } = await supabaseService
    .from("login_attempts")
    .select("*")
    .eq("identifier", identifier)
    .eq("attempt_type", "job_application")
    .single();

  const { data: fingerprintData } = await supabaseService
    .from("login_attempts")
    .select("*")
    .eq("fingerprint", fingerprint)
    .eq("attempt_type", "job_application_fp")
    .single();

  const data =
    (identifierData?.attempts || 0) > (fingerprintData?.attempts || 0)
      ? identifierData
      : fingerprintData;
  const actualAttemptType =
    data === identifierData ? "job_application" : "job_application_fp";
  const actualIdentifier = data === identifierData ? identifier : fingerprint;

  const now = new Date();

  if (data) {
    const lastAttempt = new Date(data.last_attempt_at);
    const minutesAgo = (now.getTime() - lastAttempt.getTime()) / 60000;

    if (data.blocked_until && new Date(data.blocked_until) > now) {
      return { allowed: false };
    }

    if (minutesAgo > windowMinutes) {
      await supabaseService
        .from("login_attempts")
        .update({
          attempts: 1,
          last_attempt_at: now.toISOString(),
          blocked_until: null,
          fingerprint,
        })
        .eq("identifier", actualIdentifier)
        .eq("attempt_type", actualAttemptType);
      return { allowed: true };
    }

    if (data.attempts >= limit) {
      const blockedUntil = new Date(now.getTime() + windowMinutes * 60000);
      await supabaseService
        .from("login_attempts")
        .update({ blocked_until: blockedUntil.toISOString() })
        .eq("identifier", actualIdentifier)
        .eq("attempt_type", actualAttemptType);
      return { allowed: false };
    }

    await supabaseService
      .from("login_attempts")
      .update({
        attempts: data.attempts + 1,
        last_attempt_at: now.toISOString(),
        fingerprint,
      })
      .eq("identifier", actualIdentifier)
      .eq("attempt_type", actualAttemptType);
    return { allowed: true };
  }

  await supabaseService.from("login_attempts").insert([
    { identifier, attempt_type: "job_application", attempts: 1, fingerprint },
    {
      identifier: fingerprint,
      attempt_type: "job_application_fp",
      attempts: 1,
      fingerprint,
    },
  ]);
  return { allowed: true };
}

type JobApplicationRequest = ReturnType<typeof jobApplicationSchema.parse>;

const handler = async (
  req: Request,
  validatedData: JobApplicationRequest | null,
  corsHeaders: Headers,
) => {
  const corsObj = Object.fromEntries(corsHeaders);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Rate limiting check
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const fingerprint = await generateFingerprint(req, ipAddress);

    const rateLimitResult = await checkRateLimit(
      supabase,
      ipAddress,
      fingerprint,
      3,
      60,
    );
    if (!rateLimitResult.allowed) {
      log.warn("Rate limit exceeded", { ipAddress });
      return new Response(
        JSON.stringify({
          error: "Too many submission attempts. Please try again later.",
        }),
        {
          status: 429,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    if (!validatedData) throw new Error("Missing validated data");

    log.info("Processing job application", { email: validatedData.email });

    // Validate file size
    const estimatedFileSize = validatedData.resumeFile.data.length * 0.75;
    if (estimatedFileSize > 5242880) {
      return new Response(
        JSON.stringify({ error: "Resume file size exceeds 5MB limit" }),
        {
          status: 400,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    // Decode base64 file data
    const fileData = Uint8Array.from(atob(validatedData.resumeFile.data), (c) =>
      c.charCodeAt(0),
    );

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedFileName = validatedData.resumeFile.name.replace(
      /[^a-zA-Z0-9.-]/g,
      "_",
    );
    const filePath = `${timestamp}_${sanitizedFileName}`;

    // Upload resume to storage
    const { error: uploadError } = await supabase.storage
      .from("resumes")
      .upload(filePath, fileData, {
        contentType: validatedData.resumeFile.type,
        upsert: false,
      });

    if (uploadError) {
      log.error("Resume upload error", uploadError);
      return new Response(
        JSON.stringify({ error: "Unable to upload resume. Please try again." }),
        {
          status: 500,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    log.info("Resume uploaded successfully", { filePath });

    // Insert job application record
    const { data: application, error: insertError } = await supabase
      .from("job_applications")
      .insert({
        job_posting_id: validatedData.jobPostingId || null,
        full_name: validatedData.fullName,
        email: validatedData.email,
        phone: validatedData.phone || null,
        cover_letter: validatedData.coverLetter || null,
        resume_path: filePath,
        applicant_id: validatedData.applicantId || null,
        status: "pending",
      })
      .select()
      .single();

    if (insertError) {
      log.error("Application insert error", insertError);

      // Clean up uploaded file if database insert fails
      await supabase.storage.from("resumes").remove([filePath]);

      return new Response(
        JSON.stringify({
          error: "Unable to submit application. Please try again.",
        }),
        {
          status: 500,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    log.info("Job application submitted successfully", {
      applicationId: application.id,
    });

    // Fetch admin emails and send notification
    try {
      const { data: adminRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      if (adminRoles && adminRoles.length > 0) {
        const userIds = adminRoles.map((r: { user_id: string }) => r.user_id);
        const { data: adminProfiles } = await supabase
          .from("profiles")
          .select("email")
          .in("id", userIds);

        if (adminProfiles && adminProfiles.length > 0) {
          await supabase.functions.invoke("send-order-confirmation", {
            body: {
              type: "job_application",
              applicationId: application.id,
              jobTitle: validatedData.jobTitle || "Position",
              applicantName: validatedData.fullName,
              applicantEmail: validatedData.email,
              adminEmails: adminProfiles
                .map((p: { email: string }) => p.email)
                .filter(Boolean),
            },
          });
          log.info("Admin notification emails sent");
        }
      }
    } catch (emailError) {
      log.error("Error sending admin notifications", emailError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        applicationId: application.id,
        message: "Application submitted successfully",
      }),
      {
        status: 200,
        headers: { ...corsObj, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    log.error("Error in submit-job-application function", error);

    // Fallback if corsObj isn't defined yet
    const headers =
      typeof corsObj !== "undefined"
        ? { ...corsObj, "Content-Type": "application/json" }
        : {
            ...Object.fromEntries(corsHeaders),
            "Content-Type": "application/json",
          };

    return new Response(
      JSON.stringify({
        error: "An unexpected error occurred. Please try again later.",
      }),
      {
        status: 500,
        headers,
      },
    );
  }
};

serve(
  withValidation(
    {
      allowedMethods: ["POST"],
      schema: jobApplicationSchema as any,
      requireAuth: false,
    },
    handler,
  ),
);
