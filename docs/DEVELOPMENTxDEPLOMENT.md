# Development & Deployment Guide — LUXE

> **Last Updated:** May 30, 2026
> **When to read:** when setting up locally, building, or deploying
> **Read time:** 10-15 minutes

Everything you need to run, build, and deploy the Luxee store.

---

## Local Development

### Requirements

- Node.js 18 or higher
- npm (or pnpm)

### Setup

```bash
# Install dependencies
npm install

# Start the dev server (port 5000)
npm run dev
```

The app runs at `http://localhost:5000`. On Replit it is accessible via the preview pane automatically.

### Environment Variables

The following frontend variables must be set in Vercel (and pulled to local `.env.local`):

| Variable                          | Description                                      |
| --------------------------------- | ------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`        | Supabase project URL                             |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`   | Supabase anon/public key                         |
| `NEXT_PUBLIC_SUPABASE_PROJECT_ID` | Supabase project ID (used in edge function URLs) |
| `NEXT_PUBLIC_SENTRY_DSN`          | Frontend Sentry DSN (optional)                   |

These are prefixed with `NEXT_PUBLIC_` so Next.js exposes them to the browser bundle at build time.

### Sync Environment from Vercel

If your project is deployed on Vercel, you can pull environment variables directly into `.env.local`.

```bash
# Link project once (interactive)
npm run vercel:link

# Pull Vercel project settings locally
npm run vercel:pull

# Pull development env vars to .env.local
npm run env:pull
```

One-step sync:

```bash
npm run env:sync
```

Other environments:

```bash
npm run env:pull:preview
npm run env:pull:production
```

Notes:

- `NEXT_PUBLIC_*` variables are exposed to the frontend bundle.
- Keep server-only secrets (for example service role keys) non-`NEXT_PUBLIC_` and use them only in backend/edge runtimes.

### Supabase Edge Function Secrets

Set server-only secrets in Supabase (not Vercel):

- `RESEND_API_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `INTERNAL_FUNCTION_SECRET`
- `ALLOWED_ORIGINS`
- `SITE_URL`
- `SENTRY_DSN`
- `ENVIRONMENT`
- `DENO_ENV`

You can push local values to Supabase with:

```bash
npx supabase secrets set --project-ref sburayooxkrtspryhlhg --env-file .env.local
```

Supabase-managed reserved vars (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are provided automatically.

---

## Available Scripts

| Command               | Purpose                                    |
| --------------------- | ------------------------------------------ |
| `npm run dev`         | Start the Next.js dev server on port 5000  |
| `npm run build`       | Production build (Prisma generate + Next)  |
| `npm run start`       | Start the production server on port 5000   |
| `npm run lint`        | Run ESLint                                 |
| `npm run env:sync`    | Sync env from Vercel (one-step)            |
| `npm run env:pull`    | Pull dev env vars to `.env.local`          |
| `npm run vercel:link` | Link project to Vercel                     |

---

## Next.js Configuration

The dev server is configured by the `dev` script (`next dev --hostname 0.0.0.0 --port 5000`). Replit's preview pane proxies requests through a different origin, so the server binds to `0.0.0.0`.

### PostCSS / Tailwind

Tailwind CSS is configured through `postcss.config.mjs`:

```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

Do **not** add Tailwind plugins to `next.config.mjs`; they belong in the PostCSS config.

---

## Project Build

### Production Build

```bash
npm run build
```

The build runs `prisma generate` and then `next build`. Next.js writes the optimized output to `.next/`. Route-level code splitting is handled by the App Router.

### PWA

PWA support was part of the legacy Vite build and is not configured in the Next.js app.

---

## Supabase Edge Functions

Edge functions live in `supabase/functions/`. Each is a Deno TypeScript module.

### Deploying Edge Functions

```bash
# Deploy all functions
supabase functions deploy

# Deploy a specific function
supabase functions deploy send-2fa-code
```

### Local Development with Functions

```bash
supabase start          # Start local Supabase stack
supabase functions serve  # Serve functions locally
```

### Key Functions

| Function                    | Trigger                   |
| --------------------------- | ------------------------- |
| `stripe-checkout`           | POST from checkout page   |
| `stripe-webhook`            | Stripe webhook events     |
| `verify-stripe-payment`     | Verify payment            |
| `send-2fa-code`             | 2FA email OTP request     |
| `verify-2fa-code`           | 2FA code verification     |
| `check-2fa-status`          | Check 2FA enrollment      |
| `toggle-2fa`                | Enable/disable 2FA        |
| `send-order-confirmation`   | New order placed          |
| `send-welcome-email`        | New user signup           |
| `send-password-reset`       | Password reset request    |
| `send-email-verification`   | Email verification        |
| `verify-email-code`         | Verify email code         |
| `send-contact-email`        | Contact form submission   |
| `send-review-notification`  | New review submitted      |
| `send-lockout-notification` | Account lockout alert     |
| `newsletter-subscribe`      | Newsletter form submit    |
| `newsletter-unsubscribe`    | Unsubscribe from list     |
| `get-recommendations`       | Product detail page       |
| `get-products-cached`       | Cached product listing    |
| `get-dashboard-stats`       | Admin dashboard load      |
| `get-admin-users`           | Admin user list           |
| `send-bulk-email`           | Admin email campaign      |
| `manage-employee-role`      | Admin employee management |
| `remove-admin-role`         | Revoke admin access       |
| `verify-admin`              | Verify admin privileges   |
| `hire-applicant`            | Process job hire          |
| `submit-job-application`    | Job application form      |
| `admin-products`            | Admin product operations  |
| `admin-inventory`           | Inventory management      |
| `checkout`                  | Process order checkout    |
| `resolve-auth-gate`         | Resolve auth gate checks  |
| `check-rate-limit`          | General rate limiter      |
| `check-otp-rate-limit`      | OTP rate limiting         |
| `abandoned-cart-reminder`   | Scheduled email job       |

---

## Database

Luxee uses **Supabase PostgreSQL**.

### Key Tables

| Table                      | Purpose                                  |
| -------------------------- | ---------------------------------------- |
| `products`                 | Product catalog                          |
| `categories`               | Product categories                       |
| `orders`                   | Customer orders                          |
| `order_items`              | Line items per order                     |
| `profiles`                 | User profiles                            |
| `user_roles`               | Role assignments (admin, employee roles) |
| `favorites`                | Wishlist items                           |
| `reviews`                  | Product reviews                          |
| `discount_codes`           | Promo codes                              |
| `shipping_methods`         | Shipping options and rates               |
| `store_settings`           | Dynamic key/value store config           |
| `blog_posts`               | Blog content                             |
| `faqs`                     | FAQ entries                              |
| `job_postings`             | Career listings                          |
| `job_applications`         | Applicant submissions                    |
| `advertisements`           | Promo banners                            |
| `newsletter_subscribers`   | Email list                               |
| `email_campaigns`          | Bulk email records                       |
| `notification_preferences` | Per-user notification settings           |
| `abandoned_cart_emails`    | Abandoned cart tracking                  |

### Row-Level Security (RLS)

RLS is enabled on most tables via database migrations. Key policies:

- `products` — Public read (active/published), admin write
- `orders` — Users see own orders, admins see all
- `profiles` — Users see own profile, admins read all
- `cart_items` — Users manage own cart
- `favorites` — Users manage own wishlist
- `reviews` — Public read (approved), admin manage all
- `user_roles` — Read by authenticated users, admin manage

RLS policies reference the `has_role()` and `is_owner()` helper functions for role-based access.

### Schema Changes

When making schema changes:

1. Write and test SQL in Supabase Studio
2. Add migration files to `supabase/migrations/` for version control
3. Run `supabase db push` to apply to remote

---

## Deployment (Vercel)

The app is deployed on **Vercel** as a static SPA.

### vercel.json

The full `vercel.json` includes SPA rewrites, OG image social sharing, security headers (CSP, HSTS), and cache headers for assets. Key structure:

```json
{
  "rewrites": [
    { "source": "/admin/(.*)", "destination": "/index.html" },
    {
      "source": "/products/:id",
      "destination": "/api/og/product?id=:id",
      "condition": "social bots"
    },
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    },
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=63072000; includeSubDomains; preload"
        },
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; ..."
        },
        {
          "key": "Permissions-Policy",
          "value": "accelerometer=(), camera=(), ..."
        }
      ]
    }
  ]
}
```

The SPA rewrite ensures all routes resolve to `index.html`, allowing React Router to handle client-side navigation.

### Deploying

```bash
# Via Vercel CLI
vercel deploy --prod

# Or push to the connected GitHub branch for auto-deploy
git push origin main
```

### Environment Variables on Vercel

Set in the Vercel project dashboard under Settings → Environment Variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SUPABASE_PROJECT_ID`
- `NEXT_PUBLIC_SENTRY_DSN` (optional)

---

## Monitoring & Observability

### Sentry

Sentry initialization lives in `src/shared/lib/sentry.ts` and reads `NEXT_PUBLIC_SENTRY_DSN`.

Errors are automatically captured and sent to the configured Sentry DSN.

### Google Analytics

Google Analytics (gtag.js) tracks page views with ID `G-8ET9035WN0`. Page tracking is handled by the `usePageTracking` hook which fires on every route change.

### Logs

In development, `src/shared/lib/logger.ts` provides a structured logger:

```ts
import { logger } from "@/shared/lib/logger";
logger.info("Cart loaded", { itemCount: 3 });
logger.error("Checkout failed", error);
```

In production, Sentry captures all `logger.error` calls automatically.

---

## Troubleshooting

### Dev Server Not Showing in Preview

1. Confirm the `Frontend` workflow is running (`npm run dev`)
2. Check the server is bound to `0.0.0.0` (not `127.0.0.1`)
3. Verify port is set to `5000`
4. Hard-refresh the preview pane after restarting the workflow

### Tailwind Classes Not Applying

The most common cause is a misconfigured PostCSS setup. Ensure:

- `postcss.config.mjs` exists with the `@tailwindcss/postcss` plugin
- `next.config.mjs` does **not** configure Tailwind plugins
- Tailwind scans `./src/**/*.{ts,tsx}` via the Tailwind v4 setup

### Supabase Not Loading Data

Check the browser console for API key errors. The Supabase anon key must match the project URL. Fallbacks are in place (guest cart preserved, default shipping method injected) so the checkout flow will not break entirely.

### TypeScript Errors After Editing

```bash
npx tsc --noEmit
```

Fix all errors before committing. The most common issues are:

- Accessing properties not in an interface (check `src/integrations/supabase/types.ts`)
- Missing imports after moving code between files
- Wrong return types in async functions

---

## Updating the Docs

When you make a significant change, update:

1. `docs/README.md` — if features are added or removed
2. `docs/ARCHITECTURE.md` — if the tech stack or structure changes
3. `docs/DEVELOPMENTxDEPLOMENT.md` — if the dev/deploy process changes
4. `docs/MASTER_FEATURE_INVENTORY.md` — if features are added/removed
5. `docs/FEATURES.md` — if complex features are added or modified
