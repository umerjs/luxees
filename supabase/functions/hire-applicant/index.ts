import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req: Request) => {
    // Handle CORS
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        // 1. Authenticate admin user
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        const token = authHeader.replace("Bearer ", "");
        const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

        if (authError || !user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // Verify admin role
        const { data: callerRole } = await supabaseAdmin
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .eq("role", "admin")
            .maybeSingle();

        if (!callerRole) {
            return new Response(JSON.stringify({ error: "Forbidden: Admin access required" }), {
                status: 403,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // 2. Parse request
        const { applicationId, role = "employee" } = await req.json();

        if (!applicationId) {
            return new Response(JSON.stringify({ error: "Missing applicationId" }), {
                status: 400,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        // 3. Fetch application details
        const { data: application, error: appError } = await supabaseAdmin
            .from("job_applications")
            .select("email, full_name, id")
            .eq("id", applicationId)
            .single();

        if (appError || !application) {
            return new Response(JSON.stringify({ error: "Application not found" }), {
                status: 404,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        const email = application.email.toLowerCase();
        let targetUserId: string | null = null;
        let actionTaken = "";

        // 4. Check if user exists
        // Note: listUsers is admin-only, requires service role
        const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
        // In production with many users, filter better (e.g. by email if supported, or loop if small scale)
        // Actually, createClient with service role usually has admin.listUsers() but filter is tricky.
        // Let's try getUserByEmail if available or iterate.
        // Optimally: attempt to invite. If fail "user already exists", then update role.

        // Better approach: Try to create/invite.
        // Supabase Admin Invite: Sends an email if user doesn't exist.
        // If user exists, we just need their ID.

        // Let's check `profiles` table first as a proxy for existing users (since we sync profiles)
        const { data: existingProfile } = await supabaseAdmin
            .from("profiles")
            .select("id")
            .eq("email", email)
            .maybeSingle();

        if (existingProfile) {
            // User exists
            targetUserId = existingProfile.id;
            actionTaken = "promoted";
        } else {
            // User does not exist, send invite
            const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email);

            if (inviteError) {
                // Fallback: If invite fails because "user already registered" but no profile?
                // This is a rare edge case.
                throw inviteError;
            }
            targetUserId = inviteData.user.id;
            actionTaken = "invited";
        }

        // 5. Assign Role
        if (targetUserId) {
            // Remove existing role constraints if any (we want to overwrite or add?)
            // The implementation plan says "Assign role".
            // Let's first delete any existing role to be clean (single role system)
            await supabaseAdmin.from("user_roles").delete().eq("user_id", targetUserId);

            const { error: roleError } = await supabaseAdmin.from("user_roles").insert({
                user_id: targetUserId,
                role: role
            });

            if (roleError) throw roleError;
        }

        // 6. Update Application Status
        const { error: updateError } = await supabaseAdmin
            .from("job_applications")
            .update({ status: "hired" }) // Using 'hired' status
            .eq("id", applicationId);

        if (updateError) throw updateError;

        return new Response(JSON.stringify({
            success: true,
            message: `Applicant ${actionTaken} successfully`,
            userId: targetUserId
        }), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        });

    } catch (error: any) {
        console.error("Error hiring applicant:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
});
