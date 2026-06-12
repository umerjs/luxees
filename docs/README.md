# LUXEES – Premium Fashion E-Commerce Platform

[![Deploy](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://luxee-store.vercel.app)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3%2B-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-cyan?logo=react)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-blue)](#license)

A modern, full-stack **premium fashion e-commerce platform** built with React 19, TypeScript, and Supabase. LUXEES provides a sophisticated customer experience, comprehensive admin/employee management, real-time inventory tracking, advanced authentication (2FA), and multi-role authorization.

**🌍 Live:** https://luxee-store.vercel.app  
**📚 Documentation:** See [docs/README.md](docs/README.md) for operational guides

---

## ✨ Key Highlights

- **100+ React Components** – Fully typed, reusable, optimized (55+ shadcn/ui + 50+ custom)
- **64 Pages** – Customer storefront (28), admin portal (22), employee dashboards (9), +5 utility pages
- **237 Total Features** – See [MASTER_FEATURE_INVENTORY.md](MASTER_FEATURE_INVENTORY.md) for complete list
- **8 User Roles** – Granular permission hierarchy (admin, 5 employee types, customer, public)
- **Real-time Updates** – Live order tracking, inventory, and activity indicators
- **Security-First** – Row-Level Security (RLS), CASL authorization, 2FA (OTP + TOTP)
- **Advanced Checkout** – Multi-step flow with saved addresses, Stripe payments, promo codes
- **AI-Powered** – Product recommendations, smart related products
- **SEO-Optimized** – Structured data (JSON-LD), dynamic meta tags, sitemap
- **PWA Ready** – Installable as native app with offline support
- **Pakistan-Focused** – PKR pricing, local shipping carriers, regional compliance

---

## 📋 Feature Summary

### Customer Features

- **Product Discovery** – Browse, search, filter by category/price/size/rating
- **Shopping Cart** – Add/remove items, save for later, guest persistence
- **Wishlist** – Save favorites across sessions
- **Checkout** – 4-step flow (contact → address → shipping → payment)
- **Stripe Payments** – Secure credit card processing
- **Order Tracking** – Real-time status updates and delivery tracking
- **Reviews & Ratings** – Submit and view verified customer reviews
- **Account Management** – Profile, saved addresses, 2FA setup
- **Notifications** – Email and push notifications
- **Content** – Blog articles, FAQs, job postings, about/contact pages

### Admin Features

- **Dashboard** – KPI overview (revenue, orders, users, conversion rate)
- **Product Management** – CRUD operations, CSV import/export, inventory
- **Order Management** – Order tracking, delivery assignment, returns processing
- **Employee Management** – Hire, role assignment, permission management
- **Customer Management** – User list, profile viewing, status management
- **Content Management** – Blog editor (WYSIWYG), FAQ, job postings, ads
- **Review Moderation** – Approve/reject/feature reviews
- **Email Campaigns** – Template editor, bulk sends, abandoned cart recovery
- **Analytics** – Revenue trends, order trends, customer insights
- **Discount Management** – Promo codes, sales events, product grouping

### Employee Features

- **Role-Specific Dashboards** – Delivery, warehouse, support, manager views
- **Order Visibility** – Only see assigned/relevant orders
- **Inventory Access** – Warehouse staff can update stock
- **Customer Support** – Reply to messages, manage tickets
- **Order Chat** – Per-order communication with customers

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ / npm
- **Supabase Account** (free tier sufficient)
- **Vercel Account** (optional, for hosting)
- **Stripe Account** (for payments)
- **Google OAuth** (for sign-in)
- **Resend Account** (for emails)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/username/luxees.git
cd luxees

# 2. Install dependencies
npm install

# 3. Set up environment variables
npm run env:sync

# This syncs development environment variables from Vercel.
# If you don't use Vercel yet, create .env.local manually:
# VITE_SUPABASE_URL=your_supabase_url
# VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
# VITE_SUPABASE_PROJECT_ID=your_project_id
# VITE_SENTRY_DSN=your_sentry_dsn (optional)

# 4. Start development server
npm run dev

# Runs on http://localhost:5000
```

### First-Time Setup Checklist

**Frontend Configuration:**

- [ ] Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`
- [ ] Test login page (should work without social auth initially)

**Google OAuth Setup:**

- [ ] Follow [docs/AUTH_QUICKSTART.md](docs/AUTH_QUICKSTART.md) for quick setup
- [ ] Or [docs/Google_Auth_Setup.md](docs/Google_Auth_Setup.md) for production config

**Supabase Edge Functions:**

- [ ] Install Supabase CLI: `npm install -g supabase`
- [ ] Link your project: `supabase link`
- [ ] Deploy functions: `supabase functions deploy`
- [ ] Set secrets: `supabase secrets set` (STRIPE_SECRET_KEY, RESEND_API_KEY, etc.)

**Database:**

- [ ] Migrations auto-run on `supabase link` and `supabase db push`
- [ ] Verify tables exist: `supabase db tables list`

---

## 💻 Development

### Available Commands

```bash
npm run dev               # Start dev server (port 5000)
npm run build            # Production build
npm run build:dev        # Development mode build
npm run preview          # Preview production build locally
npm run lint             # Run ESLint
npm run env:sync         # Sync environment from Vercel
npm run env:pull         # Pull dev environment variables
npm run vercel:link      # Link to Vercel project
```

### Project Structure

```
luxees/
├── src/
│   ├── components/             # React components (100+)
│   │   ├── admin/             # Admin-specific components (10)
│   │   │   └── settings/      # Store, payment, shipping settings
│   │   ├── auth/              # 2FA login view
│   │   ├── checkout/          # Checkout flow (6 components)
│   │   ├── chat/              # Real-time order chat
│   │   ├── employee/          # Employee navigation
│   │   └── ui/                # Shadcn/ui primitives (55+)
│   ├── pages/                 # Page components (64 total)
│   │   ├── employee/          # Employee dashboards (9 pages)
│   │   ├── *.tsx              # Customer pages (28 pages)
│   │   └── Admin*.tsx         # Admin pages (22 pages)
│   ├── hooks/                 # Custom hooks (34)
│   ├── contexts/              # Context providers (5)
│   ├── features/              # Feature modules (currently scaffolding)
│   ├── lib/                   # Utilities and services
│   │   ├── api/               # API client
│   │   ├── validation/        # Zod schemas
│   │   ├── abilities.ts       # CASL permission definitions
│   │   ├── storage.ts         # localStorage utilities
│   │   ├── analytics.ts       # Google Analytics integration
│   │   └── sentry.ts          # Error tracking
│   ├── integrations/          # Supabase client & types
│   ├── types/                 # TypeScript interfaces (10 files)
│   ├── layouts/               # Admin & employee layouts
│   ├── App.tsx                # Main router (lazy-loaded)
│   └── main.tsx               # Entry point
├── supabase/
│   ├── migrations/            # Database schema (59 files)
│   ├── functions/             # Edge functions (35, Deno)
│   │   ├── _shared/           # Shared helpers (12 modules: cors, auth, redis, etc.)
│   │   ├── checkout/          # Checkout & payment functions
│   │   ├── send-*/            # Email/notification functions
│   │   ├── verify-*/          # Verification functions
│   │   ├── admin-*/           # Admin CRUD functions
│   │   └── ...                # Product, automation, role management
│   └── config.toml            # Supabase project config
├── docs/                      # Operational documentation (13 files)
├── public/                    # Static assets (manifest, robots, sitemap)
├── api/                       # OG image generation for social sharing
├── .github/workflows/         # CI/CD workflows
├── .vscode/                   # Editor settings
├── vite.config.ts             # Vite configuration (PWA, code splitting)
├── tailwind.config.ts         # Tailwind theme (amber/stone)
├── tsconfig.json              # TypeScript config (@/* alias)
└── vercel.json                # Vercel deployment config (SPA rewrites, security headers)
```

### Environment Variables

**Frontend (Vercel):**

```env
VITE_SUPABASE_URL=https://project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_SUPABASE_PROJECT_ID=project_id
VITE_SENTRY_DSN=https://key@sentry.io/123456
```

**Edge Functions (Supabase Secrets):**

```env
RESEND_API_KEY=re_xxx
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=AyEd...
SENTRY_DSN=https://key@sentry.io/123456
SITE_URL=https://luxee-store.vercel.app
ENVIRONMENT=production
```

---

## 🎯 Usage Examples

### Example 1: Customer Browsing Products

```typescript
// Customer visits /products with filters
// Components: ProductGrid, ProductFilters, ProductCard
// Data flow:
// 1. useProducts() hook fetches filtered products via Supabase
// 2. useProductFilters() manages filter state
// 3. ProductGrid renders paginated results with virtual scrolling
// 4. ProductCard shows image, price, rating, badges
// 5. Click "Quick View" → QuickView modal
// 6. Click card → ProductDetail page with reviews, recommendations

// Files involved:
// - src/pages/Products.tsx
// - src/components/ProductFilters.tsx
// - src/components/ProductGrid.tsx
// - src/hooks/useProducts.ts
```

### Example 2: Adding Items to Cart

```typescript
// Customer clicks "Add to Cart" on product card
// 1. StickyAddToCart component opens variant selector modal
// 2. User selects size/color
// 3. useCart() hook calls Supabase API to add item
// 4. Cart context updated (TanStack Query cache refresh)
// 5. CartBadge shows updated count
// 6. Toast notification confirms addition
// 7. For guest users: localStorage persisted automatically

// Files involved:
// - src/hooks/useCart.ts
// - src/components/StickyAddToCart.tsx
// - src/components/CartBadge.tsx
```

### Example 3: Two-Factor Authentication Setup

```typescript
// Customer visits /account-settings
// AccountSettings page allows:
// Option A: Email OTP 2FA
// 1. User clicks "Enable Email 2FA"
// 2. EmailTwoFactorSetup component renders
// 3. Email verification form sent to user
// 4. User enters 6-digit OTP
// 5. Backend verify-2fa-code function validates and enables
// 6. Next login requires 2FA step

// Option B: Authenticator App (TOTP)
// 1. User clicks "Enable Authenticator App"
// 2. TwoFactorSetup component shows QR code
// 3. User scans with Google Authenticator/Authy
// 4. User enters verification code
// 5. toggle-2fa function enables TOTP
// 6. Next login asks for authenticator code

// Files involved:
// - src/pages/AccountSettings.tsx
// - src/components/EmailTwoFactorSetup.tsx
// - src/components/TwoFactorSetup.tsx
// - supabase/functions/send-2fa-code
// - supabase/functions/verify-2fa-code
// - supabase/functions/toggle-2fa
```

### Example 4: Admin Product Import

```typescript
// Admin visits /admin/products
// AdminProducts page with CSV import:
// 1. Admin clicks "Import CSV"
// 2. File picker allows .csv selection
// 3. csvImport.ts parses and validates:
//    - Required columns: name, price, description, category_id
//    - Optional: images, variants, tags
//    - Validates types and ranges
// 4. Shows preview of 5 rows
// 5. Admin confirms import
// 6. Edge function batch inserts products
// 7. Toast shows success/errors

// CSV Format Example:
// name,price,description,category_id,stock,images
// Premium Silk Dress,15000,"Luxee silk blend",1,50,"http://..."
// Italian Leather Shoes,8000,"Handcrafted leather",2,25,"http://..."

// Files involved:
// - src/pages/AdminProducts.tsx
// - src/lib/csvImport.ts
// - src/components/admin/ProductDialog.tsx
```

### Example 5: Order Tracking (Real-time)

```typescript
// Customer visits /orders/[orderId]
// TrackOrder page shows real-time status:
// 1. useOrderTracking() hook subscribes to order changes via Supabase Realtime
// 2. Displays timeline: Pending → Processing → Shipped → Out for Delivery → Delivered
// 3. Shows delivery partner name and phone
// 4. Shows shipping address and estimated delivery date
// 5. Real-time updates as status changes (no page refresh needed)
// 6. useOrderNotifications() sends push notifications on status change

// Event flow:
// Admin updates order status in AdminOrders
// → Supabase database trigger fires
// → useOrderTracking subscription updates
// → TrackOrder page re-renders immediately
// → OrderTrackingBadge shows badge change
// → usePushNotifications sends browser notification

// Files involved:
// - src/pages/TrackOrder.tsx
// - src/hooks/useOrderTracking.ts
// - src/hooks/useOrderNotifications.ts
// - src/components/OrderTrackingBadge.tsx
```

### Example 6: Admin Review Moderation

```typescript
// Admin visits /admin/reviews
// AdminReviews shows pending and approved reviews:
// 1. Table of reviews with customer name, rating, product
// 2. Admin can:
//    - Click review to see full text
//    - "Approve" → review shows on ProductDetail page
//    - "Reject" → review marked as rejected in DB
//    - "Feature" → review promoted to top of list
// 3. Uses CASL permission check for "product manager" role
// 4. Admin actions logged to audit_logs table

// Files involved:
// - src/pages/AdminReviews.tsx
// - supabase/migrations/review_moderation_system.sql
// - src/lib/abilities.ts (defines who can moderate)
```

### Example 7: Discount Code Application

```typescript
// Customer in checkout applies promo code
// 1. PromoCodeInput component on OrderSummary
// 2. User enters code (e.g., "SUMMER20")
// 3. On submit, edge function validate-discount-code called
// 4. Function calls apply_discount_code(p_code, p_order_amount)
//    - Validates code exists and not expired
//    - Validates usage count not exceeded
//    - Calculates discount amount (fixed or percentage)
//    - Atomically increments usage_count
// 5. Returns discount amount to checkout
// 6. OrderSummary updates with discount line item
// 7. Order total recalculates
// 8. On payment, discount is applied and saved

// Files involved:
// - src/components/checkout/OrderSummary.tsx
// - src/components/PromoCodeInput.tsx
// - src/lib/validation/checkout.ts
// - supabase/functions/validate-discount-code
// - supabase/migrations/discount_application.sql
```

### Example 8: Employee Delivery Dashboard

```typescript
// Delivery staff logs in via /admin-auth
// Directed to /employee/delivery-dashboard
// 1. Dashboard shows orders assigned to this delivery person
// 2. useEmployeeOrders() hook filters by employee_id
// 3. Shows:
//    - Pending delivery orders (map with addresses)
//    - Delivered orders (checked off)
//    - Customer contact info
// 4. Delivery person can update order status:
//    - "Out for Delivery"
//    - "Delivered"
// 5. Customer gets real-time notification of status change
// 6. Permission check: @casl/react Can() wrapper ensures only delivery role can access

// Files involved:
// - src/pages/employee/DeliveryDashboard.tsx
// - src/hooks/useEmployeeOrders.ts
// - src/components/admin/ProtectedRoleRoute.tsx
// - src/lib/abilities.ts
```

---

## 🏗️ Architecture Overview

### Technology Stack

| Layer              | Technology                                | Purpose                          |
| ------------------ | ----------------------------------------- | -------------------------------- |
| **Frontend**       | React 19, TypeScript, Vite                | UI, state management, routing    |
| **Styling**        | Tailwind CSS, shadcn/ui, Radix UI         | Design system, components        |
| **Backend**        | Supabase (PostgreSQL + Edge Functions)    | Database, auth, serverless logic |
| **State**          | TanStack Query, Context API, custom hooks | Server/client state              |
| **Payment**        | Stripe                                    | Credit card processing           |
| **Email**          | Resend                                    | Transactional email              |
| **Caching**        | Upstash Redis                             | Product cache, rate limiting     |
| **Error Tracking** | Sentry                                    | Error monitoring                 |
| **Analytics**      | Google Analytics 4                        | User behavior tracking           |
| **Hosting**        | Vercel (frontend), Supabase (backend)     | Deployment                       |

### Data Flow Diagram

```
Customer Browser
    ↓
[React SPA] ← Queries → [Supabase API]
    ↓                        ↓
[Components]           [PostgreSQL DB]
[Hooks]                    ↓
[Context]            [RLS Policies]
    ↓                    [Audit Logs]
[TanStack Query]
    ↓
[Stripe SDK] ← → [Stripe API] ← → Payments
                      ↓
                 Webhook Verification

Edge Functions (Deno)
    ↓
[send-2fa-code] → Resend API → Email
[stripe-webhook] → Stripe verification
[get-products-cached] → Upstash Redis
[get-recommendations] → AI model
```

### Authentication Flow

```
1. Email/Password:
   User → Auth Page → Supabase Auth → Session Token → AuthContext

2. Google OAuth:
   User → Google Login → Supabase Provider → Session Token → AuthContext

3. 2FA Setup:
   User → AccountSettings → send-2fa-code function → Email OTP →
   User enters code → verify-2fa-code function → Session with 2FA flag

4. Protected Routes:
   Route → ProtectedRoute component → Check AuthContext.user →
   If authenticated → render page, else → redirect to /auth
```

### Authorization Flow

```
User Login
    ↓
AuthContext fetches user_roles table
    ↓
AbilityContext builds CASL ability based on role
    ↓
Component uses <Can I="create" a="Product"> wrapper
    ↓
If permission exists → render component, else → render null/fallback

Server-side:
RLS policies on each table enforce permissions
Example: products table
  - Public can SELECT published=true
  - Product Manager can SELECT/UPDATE/INSERT
  - Customer can only SELECT
  - Warehouse staff can SELECT/UPDATE inventory column
```

---

## 🔐 Security

### Frontend Security

- **CSRF Protection** – Token validation on state-changing requests
- **XSS Prevention** – React auto-escapes JSX, DOMPurify sanitizes user input
- **PKCE OAuth** – Proof Key for Code Exchange (prevents authorization code interception)
- **Secure Session Storage** – Supabase SDK uses secure, httpOnly-like storage

### Backend Security

- **Row-Level Security (RLS)** – PostgreSQL policies on all tables
  - Users can only see their own data
  - Admins have full access
  - Employees see only assigned data
  - Public sees only published content
- **Authentication Validation** – All edge functions verify user session
- **Rate Limiting** – Check against Upstash Redis for brute-force protection
- **Input Validation** – Zod schemas validate all form inputs
- **SQL Injection Prevention** – Parameterized queries via Supabase SDK

### Data Protection

- **End-to-End Encryption** – HTTPS/TLS for all traffic
- **Password Hashing** – Supabase handles bcrypt hashing
- **Audit Logging** – All admin actions logged to audit_logs table
- **2FA Support** – Email OTP and TOTP for account recovery

### Deployment Security

- **Security Headers** – CSP, X-Frame-Options, HSTS in Vercel config
- **Environment Secrets** – Sensitive keys in Supabase secrets (not in code)
- **Token Refresh** – Automatic refresh before expiry
- **CORS Configuration** – Restrict API calls to trusted domains

---

## 📊 Deployment

### Prerequisites

- Vercel account linked to GitHub
- Supabase project created
- Stripe and Resend accounts
- Google OAuth credentials

### Vercel Deployment

```bash
# 1. Link to Vercel (one-time)
npm run vercel:link

# 2. Push to GitHub
git push origin main

# 3. Vercel auto-deploys on push
# Monitor at https://vercel.com/dashboard

# 4. Preview deployments
git checkout -b feature/new-page
# Push → Vercel creates preview URL automatically
```

### Supabase Deployment

```bash
# 1. Create production database in Supabase dashboard
# 2. Set secrets in Supabase
supabase secrets set \
  STRIPE_SECRET_KEY=sk_live_xxx \
  RESEND_API_KEY=re_xxx \
  UPSTASH_REDIS_REST_URL=https://... \
  UPSTASH_REDIS_REST_TOKEN=...

# 3. Deploy edge functions
supabase functions deploy --no-verify

# 4. Verify with curl
curl -X POST https://project-id.supabase.co/functions/v1/send-order-confirmation \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"order_id":"test"}'
```

### Environment Configuration

```env
# .env.local (development)
VITE_SUPABASE_URL=https://project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_SENTRY_DSN=https://key@sentry.io/dev

# Vercel production env vars
VITE_SUPABASE_URL=https://project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
VITE_SENTRY_DSN=https://key@sentry.io/prod
```

---

## 📚 Documentation

### Getting Started

- **[docs/README.md](docs/README.md)** – Documentation index and read order
- **[docs/DEVELOPMENTxDEPLOMENT.md](docs/DEVELOPMENTxDEPLOMENT.md)** – Local setup, build, deployment
- **[MASTER_FEATURE_INVENTORY.md](MASTER_FEATURE_INVENTORY.md)** – Complete feature list (237 features)
- **[CODEBASE_INVENTORY.md](CODEBASE_INVENTORY.md)** – Detailed codebase structure

### Operational Guides

- **[docs/AUTH_QUICKSTART.md](docs/AUTH_QUICKSTART.md)** – Quick Google OAuth setup
- **[docs/Google_Auth_Setup.md](docs/Google_Auth_Setup.md)** – Complete OAuth configuration
- **[docs/CSV_IMPORT_GUIDE.md](docs/CSV_IMPORT_GUIDE.md)** – Product CSV import format
- **[docs/REVIEW_MODERATION_GUIDE.md](docs/REVIEW_MODERATION_GUIDE.md)** – Review workflow
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** – System architecture deep-dive
- **[docs/SECURITY](docs/SECURITY)** – Security policies and vulnerability reporting

---

## 🛠️ Development Workflow

### Creating a New Feature

1. **Create a branch**

   ```bash
   git checkout -b feature/feature-name
   ```

2. **Write components**

   ```typescript
   // src/components/MyNewComponent.tsx
   export const MyNewComponent = ({ prop }: { prop: string }) => {
     return <div>{prop}</div>;
   };
   ```

3. **Create hook if needed**

   ```typescript
   // src/hooks/useMyFeature.ts
   export const useMyFeature = () => {
     const { data } = useQuery({
       queryKey: ["myFeature"],
       queryFn: async () => {
         /* fetch logic */
       },
     });
     return data;
   };
   ```

4. **Add to page**

   ```typescript
   // src/pages/MyPage.tsx
   import { MyNewComponent } from '@/components/MyNewComponent';
   import { useMyFeature } from '@/hooks/useMyFeature';

   export const MyPage = () => {
     const data = useMyFeature();
     return <MyNewComponent prop={data} />;
   };
   ```

5. **Test locally**

   ```bash
   npm run dev
   # Visit http://localhost:5000/my-page
   ```

6. **Commit and push**

   ```bash
   git add .
   git commit -m "feat: add my new feature"
   git push origin feature/feature-name
   ```

7. **Create PR** on GitHub with description of changes

### Code Style Guide

- **TypeScript** – Use strict types, avoid `any`
- **Components** – Use functional components with hooks
- **Naming** – PascalCase for components, camelCase for functions/variables
- **Imports** – Use absolute path aliases (@/components, @/hooks)
- **Styling** – Use Tailwind classes, avoid inline styles
- **Comments** – Use JSDoc for exports, inline for complex logic

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Before Submitting a PR

- Run `npm run lint` and fix any issues
- Test the feature locally at `http://localhost:5000`
- Update documentation if needed
- Verify Vercel preview deployment succeeds

---

## 📞 Support

### Get Help

- **Documentation:** Start with [docs/README.md](docs/README.md)
- **Architecture Deep-Dive:** Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Feature Questions:** See [MASTER_FEATURE_INVENTORY.md](MASTER_FEATURE_INVENTORY.md)
- **Supabase Issues:** Check [Supabase docs](https://supabase.com/docs)

### Troubleshooting

**Issue:** Environment variables not loading

```bash
# Solution: Sync from Vercel
npm run env:sync
```

**Issue:** Edge functions not deploying

```bash
# Solution: Link and deploy
supabase link
supabase functions deploy
```

**Issue:** CORS errors from Stripe

```bash
# Solution: Check ALLOWED_ORIGINS in Supabase secrets
supabase secrets set ALLOWED_ORIGINS="https://luxee-store.vercel.app,http://localhost:5000"
```

---

## 📈 Performance Metrics

| Metric                       | Target | Current |
| ---------------------------- | ------ | ------- |
| **Lighthouse Score**         | 90+    | TBD     |
| **First Contentful Paint**   | < 1.5s | TBD     |
| **Largest Contentful Paint** | < 2.5s | TBD     |
| **Time to Interactive**      | < 3.5s | TBD     |
| **Mobile Performance**       | 75+    | TBD     |

### Optimization Techniques

- **Code Splitting** – Lazy-loaded page components
- **Image Optimization** – IntersectionObserver lazy loading
- **Virtual Scrolling** – For product lists (1000+ items)
- **Memoization** – React.memo for ProductCard, etc.
- **Caching** – Upstash Redis for product data
- **Service Worker** – PWA offline support

---

## 📄 License

**Copyright © 2026 LUXEES**  
This project is licensed under the MIT License. See [docs/LICENSE](docs/LICENSE) for full terms.

See [docs/LICENSE](docs/LICENSE) for full legal terms.

---

## 🙏 Acknowledgments

Built with:

- [React 19](https://react.dev)
- [TypeScript](https://typescriptlang.org)
- [Supabase](https://supabase.com)
- [Tailwind CSS](https://tailwindcss.com)
- [shadcn/ui](https://shadcn-ui.com)
- [Stripe](https://stripe.com)
- [Vercel](https://vercel.com)

---

## 📞 Contact

- **Support Email:** support@luxee-store.com
- **GitHub Issues:** [luxees/issues](https://github.com/username/luxees/issues)
- **Live Store:** https://luxee-store.vercel.app

---

**Last Updated:** May 30, 2026  
**Version:** 1.2.0
