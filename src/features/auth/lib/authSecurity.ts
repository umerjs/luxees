import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";

/** localStorage key for post-OAuth redirect (must be a stable app-scoped string). */
export const PENDING_OAUTH_REDIRECT_KEY = "luxees:pending-oauth-redirect";

const INTERNAL_PATH_PATTERN = /^\/(?!\/)/;

const AUTH_PATHS = ["/auth", "/admin/auth"];

export function sanitizeRedirectPath(
  redirectPath: string | undefined | null,
): string | undefined {
  if (!redirectPath) return undefined;

  const trimmed = redirectPath.trim();
  if (!trimmed || !INTERNAL_PATH_PATTERN.test(trimmed)) {
    return undefined;
  }

  try {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://localhost";
    const parsed = new URL(trimmed, origin);
    if (parsed.origin !== origin) {
      return undefined;
    }
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (AUTH_PATHS.some((p) => path.startsWith(p))) {
      return undefined;
    }
    return path;
  } catch {
    return undefined;
  }
}

export function getDeviceScopedIdentifier(prefix: string): string {
  if (typeof window === "undefined") return `${prefix}-ssr`;
  const storageKey = `security:${prefix}:device-id`;
  const existing = window.localStorage.getItem(storageKey);
  if (existing) return existing;

  const deviceId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  window.localStorage.setItem(storageKey, deviceId);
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

/** True when the URL indicates a return from OAuth (PKCE code or legacy hash tokens). */
export function isOAuthCallbackUrl(): boolean {
  if (typeof window === "undefined") return false;
  const search = window.location.search;
  const hash = window.location.hash;
  return (
    search.includes("code=") ||
    search.includes("error=") ||
    search.includes("error_code=") ||
    hash.includes("access_token=") ||
    hash.includes("error_description=")
  );
}

/**
 * Waits for Supabase to finish the PKCE code exchange (detectSessionInUrl is async).
 * Exponential backoff avoids long fixed-interval polling on slow networks.
 */
export async function waitForOAuthSession(
  timeoutMs = 8000,
): Promise<Session | null> {
  const deadline = Date.now() + timeoutMs;
  let delay = 100;

  while (Date.now() < deadline) {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      logger.warn("getSession during OAuth wait failed", error);
    } else if (data.session?.user) {
      return data.session;
    }

    await new Promise((r) => setTimeout(r, delay));
    delay = Math.min(delay * 2, 1000);
  }

  return null;
}
