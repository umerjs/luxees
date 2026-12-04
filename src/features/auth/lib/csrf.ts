/**
 * CSRF (Cross-Site Request Forgery) Protection Utilities
 *
 * This module provides CSRF token generation and validation for protecting
 * state-changing operations against CSRF attacks.
 */

import { sessionStorage } from "@/shared/lib/storage";

const CSRF_TOKEN_LENGTH = 32;
const CSRF_TOKEN_KEY = "csrf_token";

/**
 * Generate a cryptographically secure random token
 */
export function generateCSRFToken(): string {
  const array = new Uint8Array(CSRF_TOKEN_LENGTH);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  }
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * Get or create a CSRF token for the current session
 * The token is stored in sessionStorage and included in forms
 */
export function getCSRFToken(): string {
  let token = sessionStorage.getItem(CSRF_TOKEN_KEY);

  if (!token) {
    token = generateCSRFToken();
    sessionStorage.setItem(CSRF_TOKEN_KEY, token);
  }

  return token;
}

/**
 * Validate a CSRF token against the stored token
 * Returns true if the token matches, false otherwise
 */
export function validateCSRFToken(token: string | null): boolean {
  if (!token) {
    return false;
  }

  const storedToken = sessionStorage.getItem(CSRF_TOKEN_KEY);

  // Use timing-safe comparison to prevent timing attacks
  if (!storedToken || token.length !== storedToken.length) {
    return false;
  }

  // Simple timing-safe comparison
  let result = 0;
  for (let i = 0; i < token.length; i++) {
    result |= token.charCodeAt(i) ^ storedToken.charCodeAt(i);
  }

  return result === 0;
}

/**
 * Regenerate CSRF token after successful form submission
 * This prevents token reuse
 */
export function regenerateCSRFToken(): string {
  const newToken = generateCSRFToken();
  sessionStorage.setItem(CSRF_TOKEN_KEY, newToken);
  return newToken;
}

/**
 * Clear CSRF token (e.g., on logout)
 */
export function clearCSRFToken(): void {
  sessionStorage.removeItem(CSRF_TOKEN_KEY);
}

/**
 * Add CSRF token to a request body
 */
export function addCSRFToBody<T extends Record<string, unknown>>(
  body: T,
): T & { _csrf: string } {
  return {
    ...body,
    _csrf: getCSRFToken(),
  };
}

/**
 * Create headers with CSRF token for API requests
 */
export function getCSRFHeaders(): Record<string, string> {
  return {
    "X-CSRF-Token": getCSRFToken(),
  };
}

/**
 * Hook for React components to use CSRF protection
 */
export function useCSRF() {
  return {
    token: getCSRFToken(),
    validate: validateCSRFToken,
    regenerate: regenerateCSRFToken,
    headers: getCSRFHeaders(),
    addToBody: addCSRFToBody,
  };
}
