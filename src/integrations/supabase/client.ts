import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { logger } from "@/lib/logger";

// Hardcoded credentials for the current Lovable Cloud project.
// These match the project this app is actually connected to.
const FALLBACK_SUPABASE_URL = "https://ystppjnzvfewdbydsayu.supabase.co";
const FALLBACK_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzdHBwam56dmZld2RieWRzYXl1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0NDQ4NTcsImV4cCI6MjA3ODAyMDg1N30.C1bTB6lqJRhzOU71EvQeoZN4AU02uyLQjl4Sti22C8k";

function isLikelyJwt(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  const parts = trimmed.split(".");
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

function resolveSupabaseUrl() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  if (typeof envUrl === "string" && envUrl.startsWith("https://")) {
    return envUrl;
  }
  return FALLBACK_SUPABASE_URL;
}

function resolveSupabaseKey() {
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (isLikelyJwt(publishableKey)) {
    return publishableKey;
  }

  if (publishableKey) {
    logger.warn(
      "Ignoring invalid VITE_SUPABASE_PUBLISHABLE_KEY format; falling back to anon key.",
    );
  }

  if (isLikelyJwt(anonKey)) {
    return anonKey;
  }

  return FALLBACK_ANON_KEY;
}

const SUPABASE_URL = resolveSupabaseUrl();
const SUPABASE_ANON_KEY = resolveSupabaseKey();

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: "sb-auth-token",
    },
  },
);
  