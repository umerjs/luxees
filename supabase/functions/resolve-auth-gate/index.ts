import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";
import { isGoogleAuthUser } from "../_shared/authProviders.ts";

const logger = createLogger("resolve-auth-gate");

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

type AuthGateValue =
  | "none"
  | "email_verify"
  | "two_factor"
  | "complete"
  | "admin_verify";

interface SupabaseEnv {
  supabaseUrl: string;
  anonKey: string;
  serviceRoleKey: string;
}

function readSupabaseEnv(): SupabaseEnv | null {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return null;
  }
  return { supabaseUrl, anonKey, serviceRoleKey };
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const env = readSupabaseEnv();
    if (!env) {
      logger.error("Missing required environment variables");
      return jsonResponse(
        500,
        { error: "internal", gate: "email_verify" },
        corsHeaders,
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse(401, { error: "missing_auth" }, corsHeaders);
    }

    const userClient = createClient(env.supabaseUrl, env.anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const serviceClient = createClient(
      env.supabaseUrl,
      env.serviceRoleKey,
    );

    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();

    if (userErr || !user) {
      return jsonResponse(401, { error: "invalid_session" }, corsHeaders);
    }

    const { data: profile, error: profileErr } = await serviceClient
      .from("profiles")
      .select(
        "auth_gate, last_email_verified_at, last_2fa_verified_at, skip_onboarding",
      )
      .eq("id", user.id)
      .single();

    if (profileErr || !profile) {
      logger.error("profile_fetch_failed", profileErr, { userId: user.id });
      return jsonResponse(
        500,
        { error: "internal", gate: "email_verify" },
        corsHeaders,
      );
    }

    // Log when email_verify gate is about to be triggered for observability
    if (profile.last_email_verified_at === null) {
      logger.info("email_verify_gate_null_last_verified", {
        userId: user.id,
        emailConfirmedAt: user.email_confirmed_at,
        isGoogle: isGoogleAuthUser(user),
      });
    }

    const { data: twoFaSettings } = await serviceClient
      .from("user_2fa_settings")
      .select("enabled")
      .eq("user_id", user.id)
      .maybeSingle();

    const { count: addressCount } = await serviceClient
      .from("customer_addresses")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    const googleUser = isGoogleAuthUser(user);
    let gate: AuthGateValue = "none";

    if (twoFaSettings?.enabled) {
      // ── Trust the DB ────────────────────────────────────────────────────────
      // verify-2fa-code is the authoritative writer: it sets auth_gate="none"
      // AND last_2fa_verified_at. Once both are present, the gate IS cleared
      // unconditionally — no timestamp comparison can override it. This prevents
      // loops caused by GoTrue updating user.last_sign_in_at on token refresh
      // (which would make signInAt > twoFaAt and re-trigger "two_factor").
      if (profile.auth_gate === "none" && profile.last_2fa_verified_at) {
        gate = "none";
      } else {
        // First-time or incomplete verification: compare timestamps.
        const signInAt = user.last_sign_in_at
          ? new Date(user.last_sign_in_at).getTime()
          : user.created_at
            ? new Date(user.created_at).getTime()
            : 0;
        const twoFaAt = profile.last_2fa_verified_at
          ? new Date(profile.last_2fa_verified_at).getTime()
          : 0;
        gate = twoFaAt >= signInAt ? "none" : "two_factor";
      }
    } else if (!googleUser) {
      const lastVerified = profile.last_email_verified_at
        ? new Date(profile.last_email_verified_at).getTime()
        : 0;
      if (Date.now() - lastVerified > THIRTY_DAYS_MS) {
        gate = "email_verify";
      }
    }

    if (
      gate === "none" &&
      profile.skip_onboarding !== true &&
      (addressCount ?? 0) === 0
    ) {
      gate = "complete";
    }

    if (profile.auth_gate !== gate) {
      const { error: writeErr } = await serviceClient
        .from("profiles")
        .update({ auth_gate: gate })
        .eq("id", user.id);

      if (writeErr) {
        logger.error("gate_write_failed", writeErr, { userId: user.id, gate });
        return jsonResponse(
          500,
          { error: "internal", gate: "email_verify" },
          corsHeaders,
        );
      }
    }

    if (googleUser && !profile.last_email_verified_at) {
      await serviceClient
        .from("profiles")
        .update({ last_email_verified_at: new Date().toISOString() })
        .eq("id", user.id);
    }

    return jsonResponse(200, { gate, success: true }, corsHeaders);
  } catch (err) {
    logger.error("resolve-auth-gate unhandled", err);
    return jsonResponse(
      500,
      { error: "internal", gate: "email_verify" },
      corsHeaders,
    );
  }
});
