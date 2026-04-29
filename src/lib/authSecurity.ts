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
