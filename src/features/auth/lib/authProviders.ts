import type { User } from "@supabase/supabase-js";

export function isGoogleAuthUser(user: User): boolean {
  return (
    user.app_metadata?.provider === "google" ||
    (user.identities ?? []).some((i) => i.provider === "google")
  );
}
