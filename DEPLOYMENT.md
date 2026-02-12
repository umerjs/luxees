# ✵ The Deployment Monolith

### Orchestrating the LUXE Production Ecosystem

This guide outlines the precise steps required to transition LUXE from a local development environment to a high-performance production state.

---

## ✦ Orchestration Map

1.  [Phase I: The Foundation (Core Identity)](#phase-i-the-foundation)
2.  [Phase II: The Intelligence (Edge Functions)](#phase-ii-the-intelligence)
3.  [Phase III: The Interface (Storefront Scale)](#phase-iii-the-interface)
4.  [Phase IV: The Finish (Final Calibration)](#phase-iv-the-finish)

---

## Phase I: The Foundation

### Provisioning the Supabase Infrastructure

**1.1 Project Initialization**

1.  Access the [Supabase Sanctuary](https://database.new).
2.  Deploy a new project named: `luxee-store-production`.
3.  **Critical**: Secure the Database Password immediately.

**1.2 Essential Credentials**
Navigate to **Settings → API** and archive:

- **Project URL**: The primary entry point.
- **Anon Key**: Client-safe communication.
- **Service Role Key**: Super-user access (Keep Secret).

**1.3 Schema Propagation**

```bash
# Link your local intelligence
npx supabase login
npx supabase link --project-ref YOUR_REF_ID

# Deploy the database blueprints
npx supabase db push
```

---

## Phase II: The Intelligence

### Deploying Serverless Edge Logic

**2.1 Secret Orchestration**
Define the environmental variables that will power the serverless layer:

```bash
npx supabase secrets set STRIPE_SECRET_KEY=sk_live_...
npx supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
npx supabase secrets set RESEND_API_KEY=re_...
npx supabase secrets set UPSTASH_REDIS_REST_URL=https://...
npx supabase secrets set UPSTASH_REDIS_REST_TOKEN=AR17...
npx supabase secrets set INTERNAL_FUNCTION_SECRET=sb_secret_...
npx supabase secrets set SUPABASE_URL=https://your-project.supabase.co
npx supabase secrets set SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

**2.2 Function Deployment**

```bash
# Push the serverless logic to the edge
npx supabase functions deploy
```

_Current Active Functions:_ 31 High-Performance Edge Functions, including `stripe-webhook`, `manage-employee-role`, `send-2fa-code`, and `get-recommendations`.

---

## Phase III: The Interface

### Storefront Distribution with Vercel

| Variable                        | Logic                          | Visibility |
| :------------------------------ | :----------------------------- | :--------- |
| `VITE_SUPABASE_URL`             | Endpoint for DB communications | Public     |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public access token            | Public     |

**3.1 Build Configuration**

1.  Connect your GitHub repository to Vercel.
2.  Select **Vite** as the architectural preset.
3.  Inject the `VITE_` variables into the project settings.
4.  Execute **Deploy**.

---

## Phase IV: The Finish

### Final Calibration & Production Polish

**4.1 Identity Redirects**
Update your [Auth Settings](https://supabase.com/dashboard/project/_/auth/url-configuration):

- **Site URL**: `https://luxee.store`
- **Redirects**: `https://luxee.store/*`

**4.2 Payment Webhooks (Stripe)**

1.  In Stripe Dashboard, point your Webhook Endpoint to:
    `https://YOUR_PROJECT.supabase.co/functions/v1/stripe-checkout`
2.  Listen for: `checkout.session.completed`, `payment_intent.succeeded`.

---

## ✵ Troubleshooting & Sovereignty

### Build Obstructions

- Ensure Node.js version is **18+**.
- Verify all environment variables carry the `VITE_` prefix for the frontend.

### Function Latency

- Check logs: `npx supabase functions logs --tail`
- Verify CORS policies in `_shared/cors.ts`.

---

### ✓ Production Ready Checklist

- [ ] Database Schema Unified (Initial & Parity)
- [ ] Edge Functions Deployed (31 Total)
- [ ] Production Secrets Synchronized (Stripe, Resend, Upstash, Internal)
- [ ] Auth Redirects Pointed to Live Domain
- [ ] Stripe Live Mode Activated
- [ ] SSL Encryption Active

---

> **Elegance is the only beauty that never fades.**  
> _Deployment complete. LUXE is live._

---

## 📜 License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for details.

> © 2025 Umer Memon. All Rights Reserved.
