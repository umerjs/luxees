# Development Guide — LUXE

This file contains the practical steps, conventions, and tips to develop and run LUXE locally and to contribute safely.

## Prerequisites
- Node.js 18+ (LTS recommended)
- npm (or pnpm/yarn — commands below use npm)
- Optional: Supabase CLI (for functions & local DB), Vercel CLI (deploy/testing)

## Install & run (local)
1. Install dependencies:
   npm install

2. Copy example env:
   cp .env.example .env
   Fill in:
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_PUBLISHABLE_KEY

3. Start dev server:
   npm run dev
   - Default Vite URL: http://localhost:5173

4. Build:
   npm run build

5. Preview production build locally:
   npm run preview

## Working with Supabase (local & cloud)
- Sign in to Supabase and create a dev project, or run the Supabase dev stack (`supabase start`) for local testing.
- Apply migrations:
  supabase db push
  or use SQL runner in the Supabase dashboard.
- Edge Functions:
  - Local serve: supabase functions serve
  - Deploy: supabase functions deploy <name> --project-ref <ref>
- Keep service_role keys out of client code. Use Edge Functions for privileged operations (inventory decrement, applying discounts).

## Code structure & where to work
- App entry: src/main.tsx — bootstraps providers
- Routing & layout: src/App.tsx — routes, auth provider, global UI shell
- Pages: src/pages/ — each route's page components
- Components: src/components/ — small, reusable UI pieces (buttons, inputs, cards)
- Hooks: src/hooks/ — domain-specific logic (useCart, useProducts, useAuth)
- API layer: src/lib/ — centralized Supabase wrapper & API functions
- Integrations: src/integrations/ — payment/email abstractions

When adding features:
- Create a feature branch: feature/<short-description>
- Add components under src/components/<FeatureName> or inside src/pages/<page>/ if page-specific.
- Keep API calls in lib/ and wrap calls in hooks for reuse and testability.

## Linting, formatting & type checks
- ESLint is configured. Run:
  npm run lint
- TypeScript types: ensure no errors before opening PR.
- Prettier (if configured): format on save or run manually.

## Testing
- Add unit tests under src/__tests__ or alongside components (Component.test.tsx).
- Add integration/e2e tests for flows like checkout and order creation.
- CI should run lint, typecheck, and tests on PRs.

## Debugging tips
- Console & network inspector for API errors.
- Check Vite overlay for runtime errors — it shows stack trace and file.
- Verify env values (VITE_SUPABASE_URL + key) match the Supabase project.
- For RLS issues: check policies in Supabase dashboard and JWT claims for the user.

## Branch & PR workflow
- Branch naming:
  - feature/<short-description>
  - fix/<short-description>
  - chore/<short-description>
- Open PR with:
  - Summary of changes
  - Screenshots for UI changes
  - Link to related issues (Closes #)
- Request at least one reviewer. Address reviews in the same branch.

## Security & secrets
- Never commit .env with secrets.
- Use platform secrets for production (Vercel Secrets, Supabase secrets, GitHub Actions secrets).
- Place sensitive logic inside Supabase Edge Functions or serverless functions that run with service credentials.

## Deploy
- Frontend: Vercel recommended — connect repo, set build command `npm run build` and set env vars listed in .env.
- Backend: Supabase (hosted) — apply migrations and deploy Edge Functions.
- CI: run migrations on deploy to staging, but be cautious applying migrations directly to production; prefer manual review.

## Helpful commands summary
- Install: npm install
- Dev: npm run dev
- Build: npm run build
- Preview: npm run preview
- Lint: npm run lint
- Supabase local: supabase start
- Supabase functions (serve): supabase functions serve
- Supabase functions (deploy): supabase functions deploy <name>

## Contribution etiquette
- Keep changes small and focused.
- Document major design decisions or schema changes in the PR.
- Add tests where appropriate.
- Respect accessibility & responsive design for UI changes.

---

If you'd like, I can:
- Open a PR that replaces the repository README.md and adds this DEVELOPMENT.md.
- Produce a short code reference (auto-generated) based on key functions and hooks in src/.
Which do you want me to do next?
