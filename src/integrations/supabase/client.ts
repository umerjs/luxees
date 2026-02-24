import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// Security: Environment variables are required - no hardcoded fallbacks
// This prevents credential exposure in source code and ensures proper configuration
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate required environment variables at startup
if (!SUPABASE_URL) {
  throw new Error(
    "VITE_SUPABASE_URL environment variable is required. " +
      "Please configure your .env file with the appropriate values.",
  );
}

if (!SUPABASE_ANON_KEY) {
  throw new Error(
    "VITE_SUPABASE_ANON_KEY environment variable is required. " +
      "Please configure your .env file with the appropriate values.",
  );
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

/**
 * Custom secure storage implementation that uses sessionStorage with
 * additional security measures. SessionStorage is less persistent than
 * localStorage and is cleared when the browser session ends.
 *
 * For enhanced security, consider implementing cookie-based storage
 * with httpOnly flags on the backend.
 */
const secureStorage = {
  getItem: (key: string) => {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      // Storage might be full or disabled
      console.warn("Session storage unavailable");
    }
  },
  removeItem: (key: string) => {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Ignore errors
    }
  },
};

export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storage: secureStorage,
      persistSession: true,
      autoRefreshToken: true,
      // Security: Detect session in URL for OAuth flows
      detectSessionInUrl: true,
      // Security: Use secure storage for tokens
      storageKey: "sb-auth-token",
    },
  },
);
