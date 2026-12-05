# Luxees Architecture

This document describes the current Next.js application structure. Route files and shared UI live under `src/`; server-side data access and Supabase Edge Functions are separate runtime boundaries.

## Technology

- Next.js 16 App Router and React 19
- TypeScript 6 and Tailwind CSS 4 through PostCSS
- Supabase Auth, Postgres, Storage, Realtime, and Deno Edge Functions
- Prisma 7 with the PostgreSQL adapter for server-side database access
- TanStack Query for server-state caching, Redux for application state, and React Context providers for shared client state
- CASL for client-side ability-aware UI

See `package.json`, `next.config.mjs`, `postcss.config.mjs`, `prisma.config.ts`, and `supabase/functions/deno.json` for executable configuration.

## Source layout

```text
src/
  app/             Next.js routes, layouts, route handlers, providers, and guards
  legacy-pages/    Existing screen components mounted by App Router route files
  features/        Feature workflows, hooks, and feature-specific UI
  entities/        Domain entity types and UI
  shared/          Reusable UI, hooks, libraries, and types
  data/            Client-side data modules
  store/           Redux store
lib/               Server-side Prisma access and domain services
prisma/            Prisma schema, migrations, and seed configuration
supabase/
  functions/       Deno Edge Functions and shared function utilities
  migrations/      Supabase SQL migrations
public/            Static assets
```

The Next.js App Router is the source of truth for URLs. Files in `src/legacy-pages/` are screen implementations, not a separate router.

## Request and state flow

1. `src/app/layout.tsx` installs the shared `Providers` tree.
2. `src/app/providers/AuthContext.tsx` restores the Supabase session and resolves role and authentication-gate state.
3. `src/app/router/RouteGuard.tsx` protects client routes and redirects for sign-in, role, and profile-completion requirements. Database policies and server/Edge Function checks remain the security boundary.
4. Feature hooks and server modules load or mutate domain data through Supabase or Prisma, depending on the operation.

The provider composition is defined in `src/app/providers.tsx`. Keep shared state there rather than creating duplicate app-wide providers inside individual routes.

## Backend boundaries

- `lib/` contains server-side query and business-logic modules. Prisma uses the PostgreSQL adapter configured in `lib/prisma.ts`.
- `supabase/functions/` contains Deno TypeScript Edge Functions. Shared auth, CORS, validation, and rate-limit utilities are under `supabase/functions/_shared/`.
- `supabase/migrations/` owns Supabase-specific database changes; `prisma/schema.prisma` and `prisma/migrations/` own the Prisma schema and migrations. Keep the two migration workflows intentional.
- Secrets belong in server or Supabase runtime configuration. Only variables explicitly prefixed with `NEXT_PUBLIC_` are intended for the browser.

## Auth flow

`useAuthFlow` in `src/features/auth/hooks/` handles sign-in, sign-up, email verification, Google OAuth, and the UI steps for two-factor authentication. `AuthProvider` owns the current session, role, and gate status. `RouteGuard` handles client-side route transitions; it does not replace server-side authorization or Supabase RLS.

## Local checks

```bash
bun run dev
bun run lint
bun run typecheck
bun run test
bun run build
```

The dev server listens on port 5000. `bun run build` generates the Prisma client before building Next.js. The `build:vercel` script (Vercel build command) also deploys Prisma migrations and should only be used in the configured deployment environment.
