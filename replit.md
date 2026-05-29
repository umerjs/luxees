# Luxee Store — Replit Project

## Overview

A full-featured luxury e-commerce platform ("Luxee Store") built with React + Vite + TypeScript. The app connects to Supabase for authentication, database (PostgreSQL), and edge functions. A Neon Postgres database is also provisioned via Replit for future server-side work.

## Architecture

- **Frontend**: React 19 + Vite, TypeScript, Tailwind CSS, shadcn/ui components
- **State**: Redux Toolkit + TanStack React Query
- **Auth & Database**: Supabase (authentication, real-time DB, edge functions)
- **Server DB**: Neon Postgres via Replit, Drizzle ORM (`shared/schema.ts`)
- **Payments**: Stripe (via Supabase edge functions)
- **Email**: Resend API (via Supabase edge functions)
- **PWA**: vite-plugin-pwa with workbox

## Running the App

The frontend dev server runs on port 5000 via the `Frontend` workflow (`npm run dev`).

## Key Environment Variables

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anonymous/public key
- `DATABASE_URL` — Neon Postgres connection string (Replit-managed)
- `STRIPE_SECRET_KEY` — Stripe secret key (set in Supabase edge function secrets)
- `RESEND_API_KEY` — Resend email API key (set in Supabase edge function secrets)

## Database

- Drizzle schema: `shared/schema.ts`
- Push schema: `npm run db:push`
- Drizzle config: `drizzle.config.ts`

## Supabase Edge Functions

Located in `supabase/functions/`. They handle: auth gate, 2FA, email verification, password reset, Stripe checkout/webhook, order confirmation, bulk email, job applications, newsletters, admin role management.

## User Preferences

- Keep Supabase credentials in environment variables, never hardcoded
- Use `npm run dev` for local development (port 5000)
- All secrets managed via Replit Secrets tab
