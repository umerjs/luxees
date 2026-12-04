// Minimal whitelist of explicit local development origins
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:3000",
  "http://localhost:5000",
];

const isAllowedOrigin = (origin: string) => {
  if (!origin) return false;
  if (allowedOrigins.includes(origin)) return true;

  try {
    const url = new URL(origin);
    const host = url.hostname;

    // Allow any Vercel, Lovable, or Replit domains for maximum developer flexibility
    // and production scalability across subdomains/renames.
    return (
      host.endsWith(".vercel.app") ||
      host.endsWith(".lovable.app") ||
      host.endsWith(".lovableproject.com") ||
      host.endsWith(".replit.dev") ||
      host.endsWith(".replit.app") ||
      host === "localhost" ||
      host === "127.0.0.1"
    );
  } catch {
    return false;
  }
};

export const getCorsHeaders = (requestOrigin: string | null) => {
  // Security: MED-003 fix — do not fall back to '*' wildcard.
  // Use a strict fallback to the primary production domain to prevent unauthorized cross-origin requests.
  const origin =
    requestOrigin && isAllowedOrigin(requestOrigin)
      ? requestOrigin
      : "https://luxee-store.vercel.app";

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-request-id, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    Vary: "Origin",
  };
};

// Default CORS headers (fallback)
export const corsHeaders = getCorsHeaders(null);
