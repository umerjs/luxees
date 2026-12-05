import { createBrowserClient } from "@supabase/ssr";

let client: ReturnType<typeof createBrowserClient> | undefined;

export function createClient() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Prefer the legacy anon key: it is a JWT, so supabase-js sends it as the
  // Authorization header that Edge Functions (verify_jwt) require. A
  // publishable key (sb_publishable_...) is not a JWT and gets rejected there.
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new Error("Supabase environment variables are not configured.");
  client = createBrowserClient(url, key);
  return client;
}
