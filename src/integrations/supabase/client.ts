import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// Use the correct Lovable Cloud project credentials
// VITE_SUPABASE_PUBLISHABLE_KEY contains the correct anon key for project kgybyezbeeivbqwqaijg
const SUPABASE_URL = "https://kgybyezbeeivbqwqaijg.supabase.co";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtneWJ5ZXpiZWVpdmJxd3FhaWpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMzg3ODAsImV4cCI6MjA4MjgxNDc4MH0.gUaglsKng-X_DBRWnTPVTIgPdvyvlPgtu0oMbCJ8q9s";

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
