import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { logger } from "@/shared/lib/logger";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  logger.warn("Supabase credentials not configured via environment variables.");
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: "sb-auth-token",
    flowType: "pkce",
  },
  global: {
    headers: {
      "x-client-info": "luxees-web",
    },
  },
});
