import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { logger } from "@/shared/lib/logger";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
// Prefer the legacy anon key: it is a JWT, so supabase-js sends it as the
// Authorization header that Edge Functions (verify_jwt) require. A
// publishable key (sb_publishable_...) is not a JWT and gets rejected there.
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "placeholder-anon-key";

if (
  SUPABASE_URL === "https://placeholder.supabase.co" ||
  SUPABASE_ANON_KEY === "placeholder-anon-key"
) {
  logger.warn("Supabase credentials not configured via environment variables.");
}

export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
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
  },
);

// Extended RPC functions not yet in generated Database types.
// Remove this type and use supabase.rpc directly after regeneration.
type ExtendedFunctions = Database["public"]["Functions"] & {
  search_users_by_email: {
    Args: { search_term: string };
    Returns: { id: string }[];
  };
  set_main_product_image: {
    Args: { p_product_id: string; p_image_id: string };
    Returns: undefined;
  };
  complete_return_and_restock: {
    Args: { p_return_id: string; p_admin_id: string };
    Returns: undefined;
  };
};

type ExtendedTables = Database["public"]["Tables"] & {
  order_chat_messages: {
    Row: {
      id: string;
      order_id: string;
      sender_id: string;
      content: string;
      is_read: boolean;
      created_at: string;
    };
    Insert: {
      id?: string;
      order_id: string;
      sender_id: string;
      content: string;
      is_read?: boolean;
      created_at?: string;
    };
    Update: {
      id?: string;
      order_id?: string;
      sender_id?: string;
      content?: string;
      is_read?: boolean;
      created_at?: string;
    };
    Relationships: [];
  };
};

type ExtendedDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions" | "Tables"> & {
    Functions: ExtendedFunctions;
    Tables: ExtendedTables;
  };
};

export const supabaseExtended = supabase as SupabaseClient<ExtendedDatabase>;
