/**
 * Security Headers Configuration
 *
 * This module provides security headers for the application.
 * These headers help protect against various attacks including XSS,
 * clickjacking, and MIME type sniffing.
 */

/**
 * Content Security Policy Configuration
 *
 * Note: This is for reference and documentation purposes.
 * The actual CSP headers should be set by the hosting platform
 * (Vercel, Netlify, etc.) or by a server-side middleware.
 */
export const CONTENT_SECURITY_POLICY = {
  "default-src": ["'self'"],
  "script-src": [
    "'self'",
    "'unsafe-inline'", // Required for inline scripts in React
    "'unsafe-eval'", // Required for some libraries
    "https://js.stripe.com",
    "https://challenges.cloudflare.com",
  ],
  "style-src": [
    "'self'",
    "'unsafe-inline'", // Required for styled-components/tailwind
    "https://fonts.googleapis.com",
  ],
  "img-src": [
    "'self'",
    "data:",
    "blob:",
    "https:",
    "https://*.supabase.co",
    "https://*.cloudinary.com",
  ],
  "font-src": ["'self'", "https://fonts.gstatic.com"],
  "connect-src": [
    "'self'",
    "https://*.supabase.co",
    "https://api.stripe.com",
    "https://o4510353348820992.ingest.us.sentry.io",
    "https://magical-coral-7547.upstash.io",
  ],
  "frame-src": [
    "'self'",
    "https://js.stripe.com",
    "https://hooks.stripe.com",
    "https://challenges.cloudflare.com",
  ],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
  "upgrade-insecure-requests": [],
};

/**
 * Convert CSP object to header value string
 */
export function cspToString(csp: typeof CONTENT_SECURITY_POLICY): string {
  return Object.entries(csp)
    .map(([directive, values]) => {
      if (values.length === 0) {
        return directive;
      }
      return `${directive} ${values.join(" ")}`;
    })
    .join("; ");
}

/**
 * Security headers that should be applied to all responses
 */
export const SECURITY_HEADERS = {
  // Prevent clickjacking
  "X-Frame-Options": "DENY",

  // Prevent MIME type sniffing
  "X-Content-Type-Options": "nosniff",

  // Enable XSS protection in browsers
  "X-XSS-Protection": "1; mode=block",

  // Referrer policy
  "Referrer-Policy": "strict-origin-when-cross-origin",

  // Permissions policy (formerly Feature-Policy)
  "Permissions-Policy": [
    "camera=()",
    "microphone=()",
    "geolocation=()",
    'payment=(self "https://js.stripe.com")',
  ].join(", "),

  // Strict Transport Security (HSTS)
  // Note: Only enable in production with HTTPS
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

/**
 * Generate security meta tags for HTML head
 * These can be used when HTTP headers cannot be set
 */
export function getSecurityMetaTags(): string {
  return `
    <meta http-equiv="X-Content-Type-Options" content="nosniff">
    <meta http-equiv="X-Frame-Options" content="DENY">
    <meta http-equiv="X-XSS-Protection" content="1; mode=block">
    <meta name="referrer" content="strict-origin-when-cross-origin">
  `.trim();
}

/**
 * Security configuration for the application
 */
export const SECURITY_CONFIG = {
  // Session timeout in minutes
  sessionTimeout: 60,

  // Maximum login attempts before lockout
  maxLoginAttempts: 5,

  // Lockout duration in minutes
  lockoutDuration: 30,

  // Password requirements
  password: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumber: true,
    requireSpecial: true,
  },

  // Rate limiting
  rateLimit: {
    // General API
    api: { requests: 60, windowSeconds: 60 },
    // Authentication endpoints
    auth: { requests: 5, windowSeconds: 300 },
    // Form submissions
    form: { requests: 5, windowSeconds: 300 },
    // Search
    search: { requests: 30, windowSeconds: 60 },
  },

  // CORS settings
  cors: {
    allowedOrigins: [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://luxee-store.vercel.app",
    ],
    allowedMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
    credentials: true,
  },
};

/**
 * Check if the current environment is production
 */
export function isProduction(): boolean {
  return import.meta.env.PROD;
}

/**
 * Check if the current environment is development
 */
export function isDevelopment(): boolean {
  return import.meta.env.DEV;
}

/**
 * Log security events (in development) or send to monitoring (in production)
 */
export function logSecurityEvent(
  event: string,
  details: Record<string, unknown>,
): void {
  if (isDevelopment()) {
    console.warn(`[Security] ${event}:`, details);
  } else {
    // In production, send to monitoring service
    // This could be Sentry, LogRocket, or a custom endpoint
    interface SentryGlobal {
      captureMessage: (
        message: string,
        options: { level: string; extra: Record<string, unknown> },
      ) => void;
    }
    const sentry = (window as unknown as { Sentry?: SentryGlobal }).Sentry;
    if (typeof window !== "undefined" && sentry) {
      sentry.captureMessage(`Security Event: ${event}`, {
        level: "warning",
        extra: details,
      });
    }
  }
}
