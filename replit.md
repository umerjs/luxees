# LUXE Premium Fashion

## Overview
LUXE is a premium fashion e-commerce storefront built with React, TypeScript, Vite, and Tailwind CSS. It uses Supabase for backend services and features a modern, elegant UI with shadcn/ui components.

## Project Architecture
- **Frontend**: React 19 with TypeScript
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS 3 with shadcn/ui components
- **State Management**: TanStack Query for server state
- **Backend**: Supabase (authentication, database, edge functions)
- **PWA**: Progressive Web App support via vite-plugin-pwa

## Key Files
- `vite.config.ts` - Vite configuration with PWA setup
- `src/` - React application source code
- `supabase/` - Supabase configuration and edge functions
- `tailwind.config.ts` - Tailwind CSS configuration

## Development
- Run `npm run dev` to start the development server on port 5000
- Run `npm run build` to create a production build
- Run `npm run preview` to preview the production build

## Environment Variables
The project uses environment variables prefixed with `VITE_` for client-side access:
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Supabase anonymous key
- `VITE_SENTRY_DSN` - Sentry error tracking

## Recent Changes
- 2026-01-30: Configured for Replit environment (port 5000, allowed hosts)
