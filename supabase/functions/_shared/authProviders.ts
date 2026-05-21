/** Shared provider checks for edge functions (mirrors src/lib/authProviders.ts). */
export function isGoogleAuthUser(user: {
  app_metadata?: Record<string, unknown>;
  identities?: Array<{ provider?: string }>;
}): boolean {
  const provider = user.app_metadata?.provider;
  if (provider === "google") return true;
  return (user.identities ?? []).some((i) => i.provider === "google");
}
