import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/** localStorage key for post-OAuth redirect (must be a stable app-scoped string). */
export const PENDING_OAUTH_REDIRECT_KEY = "luxees:pending-oauth-redirect";

const INTERNAL_PATH_PATTERN = /^\/(?!\/)/;

export function sanitizeRedirectPath(
  redirectPath: string | undefined | null,
): string | undefined {
  if (!redirectPath) return undefined;

  const trimmed = redirectPath.trim();
  if (!trimmed || !INTERNAL_PATH_PATTERN.test(trimmed)) {
    return undefined;
  }

  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return undefined;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return undefined;
  }
}

export function getDeviceScopedIdentifier(prefix: string): string {
  const storageKey = `security:${prefix}:device-id`;
  const existing = localStorage.getItem(storageKey);
  if (existing) return existing;

  const deviceId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  localStorage.setItem(storageKey, deviceId);
  return deviceId;
}

/** Authorization header for edge functions immediately after sign-in. */
export function getFunctionAuthHeaders(
  session: Session | null | undefined,
): Record<string, string> | undefined {
  const token = session?.access_token;
  if (!token) return undefined;
  return { Authorization: `Bearer ${token}` };
}

/** Best-effort session read for edge function calls. */
export async function getFunctionAuthHeadersFromClient(): Promise<
  Record<string, string> | undefined
> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return getFunctionAuthHeaders(session);
}
