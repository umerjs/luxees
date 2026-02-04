// Allowed origins for CORS - restrict to your actual domains
const allowedOrigins = [
  'https://luxee-store.vercel.app', // Production domain
  'https://luxurious-store.vercel.app', // Legacy production domain
  'http://localhost:5173', // Development
  'http://localhost:4173', // Preview
  'http://localhost:3000', // Alternative dev port
];

const isAllowedOrigin = (origin: string) => {
  if (!origin) return false;
  if (allowedOrigins.includes(origin)) return true;
  try {
    const url = new URL(origin);
    const host = url.hostname;
    return (
      host.endsWith('.vercel.app') ||
      host.endsWith('.lovable.app') ||
      host.endsWith('.lovableproject.com') ||
      host.endsWith('.replit.dev') ||
      host.endsWith('.replit.app') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      true // Temporary allow all during migration/dev
    );
  } catch {
    return false;
  }
};

export const getCorsHeaders = (requestOrigin: string | null) => {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-request-id, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  };
};

// Default CORS headers (fallback)
export const corsHeaders = getCorsHeaders(null);
