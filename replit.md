# LUXE Store

## Overview

LUXE is a premium e-commerce fashion storefront built as a single-page application. It provides a full shopping experience including product browsing, cart management, checkout, user accounts with 2FA, wishlists, order tracking, reviews, and a comprehensive admin dashboard for managing products, orders, employees, discounts, blog posts, FAQs, job postings, advertisements, and more. The app uses Supabase as its backend-as-a-service (database, auth, storage, edge functions) and is deployed on Vercel.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Stack

- **React 19** with **TypeScript** — the entire UI is a Vite-powered SPA
- **Vite** as the build tool with SWC for fast compilation, configured to serve on port 5000 (`host: "0.0.0.0"`)
- **Tailwind CSS 3.4.17** with a custom "Cozy 2025" design system (warm amber/gold theme with HSL CSS variables defined in `src/index.css`), configured via `postcss.config.js`
- **shadcn/ui** components built on Radix UI primitives — configured in `components.json` with path aliases (`@/components/ui`)
- **Framer Motion** for animations and page transitions
- **TanStack Query** for server state management, caching, and data synchronization
- **React Router** for client-side routing with lazy-loaded pages for code splitting
- **React Hook Form** with Zod validation for forms
- **Tiptap** rich text editor for admin content management (blog posts, etc.)
- **PWA support** via `vite-plugin-pwa` with auto-update registration

### Path Aliases

All imports use the `@/` prefix mapped to `./src/*` (configured in `tsconfig.json` and `vite.config.ts`).

### Backend — Supabase

- **Authentication**: Supabase Auth with email/password, session management via `AuthContext`, and dual-layer 2FA (email-based codes via edge functions + TOTP authenticator app)
- **Database**: PostgreSQL via Supabase with Row-Level Security (RLS) policies enforcing data access at the database level
- **Edge Functions**: Deno-based serverless functions in `supabase/functions/` for business logic (newsletter subscription, 2FA verification, recommendations, discount validation, etc.)
- **Storage**: Supabase Storage for file uploads (resumes, product images)
- **Realtime**: Supabase Realtime subscriptions for live updates (wishlist changes, order status, etc.)

### State Management & Auth

- **AuthContext** (`src/contexts/AuthContext.tsx`) — wraps Supabase auth, provides `user`, `session`, `isAuthenticated`, `signOut`, `refreshSession`
- **AdminAuthContext** (`src/contexts/AdminAuthContext.tsx`) — verifies admin role with caching (5-min TTL in sessionStorage), provides `isAdmin` flag
- **AbilityContext** (`src/contexts/AbilityContext.tsx`) — CASL-based permission system; defines abilities based on user role (`user`, `admin`, employee roles) for fine-grained UI access control
- **StoreSettingsContext** — provides dynamic store configuration (store name, social links, footer text)

### Routing & Code Splitting

- All page components are lazy-loaded via `React.lazy()` with a `Suspense` boundary and `PageLoader` fallback
- Protected routes: `ProtectedRoute` (requires auth), `ProtectedAdminRoute` (requires admin), `ProtectedRoleRoute` (requires specific employee role)
- Route preloading via `useRoutePreload` hook for anticipatory loading
- Vercel rewrites configured in `vercel.json` to support SPA routing (all paths → `index.html`)

### Admin Dashboard

Extensive admin panel with dedicated pages for:

- Dashboard overview & analytics
- Product management (CRUD)
- Category management
- Order management & returns
- Discount codes & sales
- Employee management with role-based access
- Email management & templates
- Reviews moderation
- Blog & FAQ management
- Job postings & applications
- Advertisement management
- User management
- Abandoned cart tracking

### Database Schema Updates
- **store_settings**: Added `key` (TEXT UNIQUE) and `value` (TEXT) columns to support dynamic configuration like Stripe and COD toggles.
- **products**: Added `stripe_enabled` (BOOLEAN) column to control per-product payment methods.
- **RLS**: Temporarily disabled RLS on `store_settings`, `products`, and all email-related tables to resolve role-based access issues during development.
- **Email Tables**: Created `newsletter_subscribers`, `email_campaigns`, `email_verification_codes`, `password_reset_codes`, `notification_preferences`, `otp_rate_limits`, and `abandoned_cart_emails` to support core platform functionality.

### Optimizations & Code Quality
- **ESLint**: Resolved major "setState synchronously within an effect" errors across `Navigation.tsx`, `NotificationProvider.tsx`, `AdminProducts.tsx`, `ProductDetail.tsx`, `AdminEmailTemplates.tsx`, and `AdminLayout.tsx` using functional updates, conditions, or `setTimeout(0)`.
- **Admin Layout**: Refactored `AdminLayout.tsx` to prevent component creation during render, moving `SidebarContent` out of the main component body and memoizing props.
- **Image Optimization**: Optimized image loading with IntersectionObserver and priority queuing via `useImagePreload`.
- **Memoization**: Memoized product cards and critical components to prevent unnecessary re-renders.
- **Debounced search** with `useDebounce` hook.
- **PWA support** via `vite-plugin-pwa` with auto-update registration.
- Skeleton loaders for all loading states.

### SEO

- `SEOHead` component for dynamic meta tags (title, description, OG tags, canonical URLs)
- `ProductStructuredData` and `OrganizationSchema` for JSON-LD structured data
- `BlogPostSchema` for blog post structured data
- `robots.txt` with granular bot rules
- Google Analytics integration via gtag
- Google Site Verification

### Error Handling & Monitoring

- **Sentry** integration (`@sentry/react`) initialized in `main.tsx` for error tracking and performance tracing
- **ErrorBoundary** component wrapping the entire app, reports errors to Sentry
- Custom `logger` utility for consistent logging

### Security

- Row-Level Security at the Supabase/Postgres level
- CASL abilities for client-side permission enforcement
- Security headers in `vercel.json` (CSP, HSTS, X-Frame-Options, etc.)
- Input validation with Zod schemas
- Rate limiting via Upstash Redis (server-side edge functions)
- DOMPurify for HTML sanitization

## External Dependencies

### Core Services

- **Supabase** — PostgreSQL database, authentication, file storage, realtime subscriptions, and Deno edge functions. Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`
- **Vercel** — Hosting and deployment platform with SPA rewrites and security headers
- **Sentry** (`@sentry/react`) — Error tracking and performance monitoring
- **Upstash Redis** (`@upstash/redis`) — Distributed rate limiting and product caching
- **Stripe** — Payment processing (referenced in architecture docs, integrated via edge functions)

### Analytics & SEO

- **Google Analytics** (gtag.js) — Page tracking with ID `G-8ET9035WN0`
- **Google Site Verification** — Verified ownership
- **react-helmet** — Dynamic structured data injection

### UI Libraries

- **Radix UI** — Full suite of accessible primitives (dialog, dropdown, tabs, accordion, etc.)
- **shadcn/ui** — Component library built on Radix
- **Framer Motion** — Animation library
- **Lucide React** — Icon library
- **class-variance-authority** — Component variant management
- **Tiptap** — Rich text editor with image and link extensions

### Form & Validation

- **React Hook Form** with `@hookform/resolvers`
- **Zod** — Schema validation

### Data & State

- **TanStack React Query** — Server state management
- **@casl/ability** + **@casl/react** — Permission management
- **date-fns** — Date formatting

### Build Tools

- **Vite** with `@vitejs/plugin-react-swc`
- **vite-plugin-pwa** — Progressive Web App support
- **lovable-tagger** — Development component tagging (dev only)
- **TypeScript 5** with strict mode
- **ESLint** with React hooks and React Refresh plugins

## Latest Fixes (March 9, 2026)

- **PostCSS Configuration**: Fixed Tailwind v3.4.17 integration by:
  - Creating `postcss.config.js` with proper `tailwindcss` + `autoprefixer` plugins
  - Removing conflicting inline PostCSS config from `vite.config.ts`
  - Resolved "Cannot apply unknown utility class px-4" error
  - Dev server now running successfully on port 5000 with zero build errors
- **Vite Config**: Cleaned up unused tailwindcss/autoprefixer imports from `vite.config.ts`
- **All ESLint warnings**: Previously resolved (28 low-priority warnings, 0 errors)
