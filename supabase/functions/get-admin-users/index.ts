import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { getCorsHeaders } from "../_shared/cors.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("get-admin-users");

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseService = createClient(supabaseUrl, supabaseServiceKey);

    // Verify caller is admin
    const { data: roleData, error: roleError } = await supabaseService
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (roleError || !roleData) {
      return new Response(
        JSON.stringify({ error: "Forbidden: Admin access required" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Fetch all user roles with active status and hire origin
    const { data: userRoles, error: rolesError } = await supabaseService
      .from("user_roles")
      .select("user_id, role, active, created_at, hired_from_application_id");

    if (rolesError) throw rolesError;

    if (!userRoles || userRoles.length === 0) {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userIds = userRoles.map((r) => r.user_id);

    // Fetch profiles and employee notes in parallel
    const [profilesResult, notesResult] = await Promise.all([
      supabaseService
        .from("profiles")
        .select("id, email, full_name, phone, created_at")
        .in("id", userIds),
      supabaseService
        .from("employee_notes")
        .select(
          "id, employee_user_id, author_user_id, note, note_type, created_at",
        )
        .in("employee_user_id", userIds)
        .order("created_at", { ascending: false }),
    ]);

    if (profilesResult.error) throw profilesResult.error;

    // Get author names for notes
    const authorIds = [
      ...new Set((notesResult.data || []).map((n) => n.author_user_id)),
    ];
    let authorProfiles: Record<string, string> = {};
    if (authorIds.length > 0) {
      const { data: authors } = await supabaseService
        .from("profiles")
        .select("id, full_name, email")
        .in("id", authorIds);
      if (authors) {
        authorProfiles = Object.fromEntries(
          authors.map((a) => [a.id, a.full_name || a.email]),
        );
      }
    }

    // Combine data
    const employees =
      profilesResult.data?.map((profile) => {
        const roleRecord = userRoles.find((r) => r.user_id === profile.id);
        const notes = (notesResult.data || [])
          .filter((n) => n.employee_user_id === profile.id)
          .map((n) => ({
            ...n,
            author_name: authorProfiles[n.author_user_id] || "Unknown",
          }));

        return {
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          phone: profile.phone,
          role: roleRecord?.role || "user",
          active: roleRecord?.active ?? true,
          hired_at: roleRecord?.created_at,
          hired_from_application_id: roleRecord?.hired_from_application_id,
          profile_created_at: profile.created_at,
          notes,
        };
      }) || [];

    return new Response(JSON.stringify(employees), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    log.error("Error in get-admin-users:", error);
    const origin = req.headers.get("origin");
    const corsHeaders = getCorsHeaders(origin);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
