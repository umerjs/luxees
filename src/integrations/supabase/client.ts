import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { logger } from "@/lib/logger";

// These are the publishable anon credentials for this project.
// The anon key is safe to include in client-side bundles — it cannot bypass RLS.
// For production hardening, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
// in your deployment environment to avoid using these bundled values.
const PROJECT_URL = "https://ystppjnzvfewdbydsayu.supabase.co";
const PROJECT_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzdHBwam56dmZld2RieWRzYXl1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0NDQ4NTcsImV4cCI6MjA3ODAyMDg1N30.C1bTB6lqJRhzOU71EvQeoZN4AU02uyLQjl4Sti22C8k";

function isValidJwt(value: string | undefined): value is string {
  if (!value) return false;
  const parts = value.trim().split(".");
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

function resolveSupabaseUrl(): string {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  if (typeof envUrl === "string" && envUrl.startsWith("https://")) {
    return envUrl;
  }
  if (envUrl) {
    logger.warn("VITE_SUPABASE_URL is set but invalid — using bundled project URL.");
  }
  return PROJECT_URL;
}

function resolveSupabaseKey(): string {
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (isValidJwt(publishableKey)) return publishableKey;
  if (publishableKey) {
    logger.warn("VITE_SUPABASE_PUBLISHABLE_KEY format is invalid — ignoring.");
  }

  if (isValidJwt(anonKey)) return anonKey;
  if (anonKey) {
    logger.warn("VITE_SUPABASE_ANON_KEY format is invalid — using bundled anon key.");
  }

  return PROJECT_ANON_KEY;
}

const SUPABASE_URL = resolveSupabaseUrl();
const SUPABASE_ANON_KEY = resolveSupabaseKey();

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: "sb-auth-token",
    // Use PKCE flow for better security against code injection attacks
    flowType: "pkce",
  },
  global: {
    headers: {
      // Helps identify client requests in Supabase logs
      "x-client-info": "luxees-web",
    },
  },
});
