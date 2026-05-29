# Luxee Store — Replit Project

## Overview

A full-featured luxury e-commerce platform ("Luxee Store") built with React + Vite + TypeScript. The app is a pure frontend that connects to Supabase for authentication, database (PostgreSQL), and 20+ edge functions.

## Architecture

- **Frontend**: React 19 + Vite, TypeScript, Tailwind CSS, shadcn/ui components
- **State**: Redux Toolkit + TanStack React Query
- **Auth & Database**: Supabase (authentication, real-time DB, edge functions)
- **Payments**: Stripe (via Supabase edge functions)
- **Email**: Resend API (via Supabase edge functions)
- **PWA**: vite-plugin-pwa with workbox

## Running the App

The frontend dev server runs on port 5000 via the `Frontend` workflow (`npm run dev`).

## Key Environment Variables

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anonymous/public key

## Supabase Edge Functions

Located in `supabase/functions/`. They handle: auth gate, 2FA, email verification, password reset, Stripe checkout/webhook, order confirmation, bulk email, job applications, newsletters, admin role management.

## User Preferences

- Keep Supabase credentials in environment variables, never hardcoded
- Use `npm run dev` for local development (port 5000)
- All secrets managed via Replit Secrets tab
- Pure Vite/React frontend — no Express server, no Drizzle ORM, no server-side code
