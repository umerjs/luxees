# LUXE Store

Production-grade React + TypeScript + Vite ecommerce storefront with Supabase, Edge Functions, and Vercel deployment.

## Stack

- React 19 + TypeScript (strict)
- Vite + SWC
- Tailwind + shadcn/ui
- Supabase (Postgres, Auth, Edge Functions, Realtime)
- Vercel (frontend hosting)
- Stripe, Resend, Upstash Redis, Sentry

## Quick Start

```bash
npm install
npm run vercel:link
npm run env:sync
npm run dev
```

App runs at `http://localhost:5000`.

## Environment Model

Use this split to avoid leaking secrets:

- **Vercel env (frontend-safe only)**: `VITE_*` variables
- **Supabase Edge Function secrets (server-only)**: Stripe, Resend, Upstash, internal secrets
- **Local `.env.local`**: pulled from Vercel for frontend and managed manually for local function testing

### Frontend variables (`VITE_*`)

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`
- `VITE_SENTRY_DSN` (optional)

### Edge Function secrets (Supabase)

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

Supabase reserved runtime variables are provided by Supabase automatically:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Useful Commands

- `npm run dev` - start local development
- `npm run build` - production build
- `npm run lint` - run ESLint
- `npm run env:sync` - pull project + development envs from Vercel
- `npm run env:pull:preview` - pull preview env to `.env.local`
- `npm run env:pull:production` - pull production env to `.env.local`

## Docs

- `docs/README.md` - docs index and read order
- `docs/DEVELOPMENTxDEPLOMENT.md` - setup, build, deploy, env workflows
- `docs/AUTH_QUICKSTART.md` - fast Google auth setup
- `docs/google-auth-setup.md` - full Google + Supabase OAuth setup
- `docs/ARCHITECTURE.md` - architecture and subsystem details
- `docs/CSV_IMPORT_GUIDE.md` - admin CSV workflows
- `docs/REVIEW_MODERATION_GUIDE.md` - moderation operations

## Security Notes

- Never commit `.env*` files with real values.
- Never expose service keys or API tokens in `VITE_*` variables.
- If a secret is ever exposed, rotate it immediately in the provider dashboard.
