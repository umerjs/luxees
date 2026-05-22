# LUXES Codebase Detailed Inventory

**Generated:** May 22, 2026  
**Project URL:** https://luxee-store.vercel.app  
**Repository:** GitHub > luxees

---

## 1. PROJECT TYPE & PURPOSE

### Overview

**LUXEES** is a full-featured **Premium Fashion E-commerce Platform** built with React 19, TypeScript, and Supabase. It's a modern, luxury fashion retail store with advanced admin/employee management, real-time inventory tracking, 2FA authentication, and comprehensive customer experience features.

### Project Type

- **Category:** Full-stack SPA e-commerce application
- **Tech Stack:** React 19 (SWC compiled) + TypeScript + Vite + Tailwind + Supabase
- **Hosting:** Vercel (frontend) + Supabase (backend/database/auth/edge functions)
- **Target Market:** Premium fashion retail, Pakistan-based (PKR pricing)
- **Key Target User:** Fashion-conscious customers seeking luxury pieces

### Key Features

- **Customer-Facing:** Product browsing, wishlists, checkout, order tracking, 2FA auth, reviews, blog, FAQ
- **Admin Portal:** Dashboard analytics, product management (CSV import/export), order/return management, employee role management, review moderation, email campaigns, abandoned cart tracking
- **Employee Roles:** Delivery staff, warehouse management, customer support, product managers, content creators
- **Integrations:** Stripe (payments), Resend (email), Upstash Redis (caching/rate limiting), Sentry (error tracking), Google Analytics, Google OAuth

### Build Configuration

- **Framework:** Vite + React SWC
- **Dev Server:** Runs on port 5000
- **Build Output:** `dist/` folder
- **PWA:** Yes, via vite-plugin-pwa

### Documentation Files

- [docs/README.md](docs/README.md) — Index to all operational docs
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Full system design, technology stack, directory structure
- [docs/AUTH_QUICKSTART.md](docs/AUTH_QUICKSTART.md) — Quick Google OAuth setup
- [docs/Google_Auth_Setup.md](docs/Google_Auth_Setup.md) — Complete OAuth configuration and troubleshooting
- [docs/DEVELOPMENTxDEPLOMENT.md](docs/DEVELOPMENT.md) — Local setup, build, deployment process
- [docs/CSV_IMPORT_GUIDE.md](docs/CSV_IMPORT_GUIDE.md) — Product CSV import/export instructions
- [docs/REVIEW_MODERATION_GUIDE.md](docs/REVIEW_MODERATION_GUIDE.md) — Review moderation workflow
- [docs/LUXURY_UI_QUICK_REFERENCE.md](docs/LUXURY_UI_QUICK_REFERENCE.md) — Design tokens and UI patterns
- [docs/Implementation_Plan.md](docs/Implementation_Plan.md) — Project roadmap
- [docs/FEATURES.md](docs/FEATURES.md) — Deep-dive technical documentation
- [docs/MASTER_FEATURE_INVENTORY.md](docs/MASTER_FEATURE_INVENTORY.md) — Complete feature catalog
- [docs/CODEBASE_INVENTORY.md](docs/CODEBASE_INVENTORY.md) — Codebase analysis (this file)
- [docs/DOCUMENTATION_AUDIT_SUMMARY.md](docs/DOCUMENTATION_AUDIT_SUMMARY.md) — Audit summary
- [docs/SUPABASE_STORAGE_SETUP.md](docs/SUPABASE_STORAGE_SETUP.md) — Storage setup guide

---

## 2. ALL API ROUTES & ENDPOINTS

### Frontend Routes (Pages)

**Customer Routes:**

- [src/pages/Index.tsx](src/pages/Index.tsx) — Homepage
- [src/pages/Products.tsx](src/pages/Products.tsx) — Product listing with filters
- [src/pages/ProductDetail.tsx](src/pages/ProductDetail.tsx) — Single product page with reviews
- [src/pages/NewArrivals.tsx](src/pages/NewArrivals.tsx) — New products collection
- [src/pages/Sale.tsx](src/pages/Sale.tsx) — Sale event page with countdown and promo codes
- [src/pages/Search.tsx](src/pages/Search.tsx) — Search results
- [src/pages/Cart.tsx](src/pages/Cart.tsx) — Shopping cart
- [src/pages/Checkout.tsx](src/pages/Checkout.tsx) — Multi-step checkout flow
- [src/pages/OrderSuccess.tsx](src/pages/OrderSuccess.tsx) — Post-purchase confirmation
- [src/pages/OrderHistory.tsx](src/pages/OrderHistory.tsx) — Customer's past orders
- [src/pages/TrackOrder.tsx](src/pages/TrackOrder.tsx) — Real-time order tracking
- [src/pages/Wishlist.tsx](src/pages/Wishlist.tsx) — Saved favorites
- [src/pages/Profile.tsx](src/pages/Profile.tsx) — Customer account profile
- [src/pages/AccountSettings.tsx](src/pages/AccountSettings.tsx) — Account settings (password, 2FA, notifications)
- [src/pages/AddressOnboarding.tsx](src/pages/AddressOnboarding.tsx) — First-time shipping address setup
- [src/pages/Returns.tsx](src/pages/Returns.tsx) — Return request form
- [src/pages/Blog.tsx](src/pages/Blog.tsx) — Blog post listing
- [src/pages/BlogPost.tsx](src/pages/BlogPost.tsx) — Single blog article
- [src/pages/FAQ.tsx](src/pages/FAQ.tsx) — Frequently asked questions
- [src/pages/Careers.tsx](src/pages/Careers.tsx) — Job listings
- [src/pages/ShippingInfo.tsx](src/pages/ShippingInfo.tsx) — Pakistan shipping info and carriers
- [src/pages/SizeGuide.tsx](src/pages/SizeGuide.tsx) — Size chart reference
- [src/pages/Contact.tsx](src/pages/Contact.tsx) — Contact form
- [src/pages/AboutUs.tsx](src/pages/AboutUs.tsx) — About the store
- [src/pages/PrivacyPolicy.tsx](src/pages/PrivacyPolicy.tsx) — Privacy policy
- [src/pages/Terms.tsx](src/pages/Terms.tsx) — Terms of service
- [src/pages/Unsubscribe.tsx](src/pages/Unsubscribe.tsx) — Newsletter unsubscribe page
- [src/pages/Auth.tsx](src/pages/Auth.tsx) — Login and signup page (Google OAuth, email/password)
- [src/pages/ForgotPassword.tsx](src/pages/ForgotPassword.tsx) — Password reset request
- [src/pages/NotFound.tsx](src/pages/NotFound.tsx) — 404 page

**Authentication Routes:**

- `/auth` — Login/signup (query params: `?redirect=<path>`)
- `/forgot-password` — Password reset

**Admin Routes:**

- [src/pages/AdminAuth.tsx](src/pages/AdminAuth.tsx) — Admin login portal
- [src/pages/AdminDashboard.tsx](src/pages/AdminDashboard.tsx) — Admin analytics dashboard
- [src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx) — Product CRUD and CSV import/export
- [src/pages/AdminCategories.tsx](src/pages/AdminCategories.tsx) — Category management
- [src/pages/AdminOrders.tsx](src/pages/AdminOrders.tsx) — Order management and delivery assignment
- [src/pages/AdminReturns.tsx](src/pages/AdminReturns.tsx) — Return request processing
- [src/pages/AdminDiscountCodes.tsx](src/pages/AdminDiscountCodes.tsx) — Promo code creation and management
- [src/pages/AdminSale.tsx](src/pages/AdminSale.tsx) — Sale event creation and management
- [src/pages/AdminEmployees.tsx](src/pages/AdminEmployees.tsx) — Employee user management and role assignment
- [src/pages/AdminUsers.tsx](src/pages/AdminUsers.tsx) — Customer user management
- [src/pages/AdminReviews.tsx](src/pages/AdminReviews.tsx) — Review moderation (approve/reject/feature)
- [src/pages/AdminBlog.tsx](src/pages/AdminBlog.tsx) — Blog post editor (WYSIWYG with Tiptap)
- [src/pages/AdminFAQ.tsx](src/pages/AdminFAQ.tsx) — FAQ management
- [src/pages/AdminJobPostings.tsx](src/pages/AdminJobPostings.tsx) — Job listing management
- [src/pages/AdminJobApplications.tsx](src/pages/AdminJobApplications.tsx) — Applicant tracking system
- [src/pages/AdminAdvertisements.tsx](src/pages/AdminAdvertisements.tsx) — Banner and popup ad management
- [src/pages/AdminEmails.tsx](src/pages/AdminEmails.tsx) — Email campaign management
- [src/pages/AdminEmailTemplates.tsx](src/pages/AdminEmailTemplates.tsx) — Email template editor
- [src/pages/AdminMessages.tsx](src/pages/AdminMessages.tsx) — Customer message inbox
- [src/pages/AdminAbandonedCarts.tsx](src/pages/AdminAbandonedCarts.tsx) — Abandoned cart tracking
- [src/pages/AdminAnalytics.tsx](src/pages/AdminAnalytics.tsx) — Extended analytics (charts, trends)
- [src/pages/AdminAccountSettings.tsx](src/pages/AdminAccountSettings.tsx) — Admin account settings

**Employee Routes:**

- [src/pages/employee/Dashboard.tsx](src/pages/employee/Dashboard.tsx) — Employee dashboard overview
- [src/pages/employee/EmployeeOrders.tsx](src/pages/employee/EmployeeOrders.tsx) — Employee order visibility
- [src/pages/employee/EmployeeInventory.tsx](src/pages/employee/EmployeeInventory.tsx) — Employee inventory access
- [src/pages/employee/EmployeeCustomers.tsx](src/pages/employee/EmployeeCustomers.tsx) — Customer list for support
- [src/pages/employee/DeliveryDashboard.tsx](src/pages/employee/DeliveryDashboard.tsx) — Delivery staff dashboard
- [src/pages/employee/WarehouseDashboard.tsx](src/pages/employee/WarehouseDashboard.tsx) — Warehouse staff dashboard
- [src/pages/employee/SupportDashboard.tsx](src/pages/employee/SupportDashboard.tsx) — Support team dashboard
- [src/pages/employee/ProductManagerDashboard.tsx](src/pages/employee/ProductManagerDashboard.tsx) — Product manager dashboard
- [src/pages/employee/ContentCreatorDashboard.tsx](src/pages/employee/ContentCreatorDashboard.tsx) — Content creator dashboard

### Supabase Edge Functions (Backend API)

**Authentication Functions:**

- `send-2fa-code` — Send email OTP for 2FA
- `verify-2fa-code` — Verify 2FA code and issue session
- `check-2fa-status` — Check if user has 2FA enabled
- `toggle-2fa` — Enable/disable 2FA for user
- `send-password-reset` — Send password reset email
- `verify-password-reset` — Verify and reset password
- `verify-email-code` — Email verification flow
- `send-email-verification` — Send verification email
- `check-otp-rate-limit` — Rate limiting for OTP requests
- `check-rate-limit` — General rate limiting
- `send-lockout-notification` — Notify user of account lockout

**Payment Processing:**

- `stripe-checkout` — Initialize Stripe checkout session
- `stripe-webhook` — Handle Stripe webhook events (payment confirmation)
- `verify-stripe-payment` — Verify Stripe payment completion

**Order Management:**

- `send-order-confirmation` — Send order confirmation email
- `checkout` — Process checkout and create order (reserved endpoint)

**Product & Recommendations:**

- `get-products-cached` — Get products with caching (Upstash Redis)
- `get-recommendations` — AI-powered product recommendations
- `admin-products` — Admin product operations

**Admin & Employee Management:**

- `manage-employee-role` — Assign/revoke employee roles
- `verify-admin` — Verify admin access (role check)
- `get-admin-users` — Get user list for admin
- `get-dashboard-stats` — Admin dashboard analytics
- `hire-applicant` — Process job application approval

**Email & Communication:**

- `send-welcome-email` — Welcome email after signup
- `send-bulk-email` — Admin bulk email campaigns
- `send-contact-email` — Contact form submission email
- `send-review-notification` — Review moderation notifications
- `newsletter-subscribe` — Newsletter signup
- `newsletter-unsubscribe` — Newsletter unsubscribe

**Inventory & Automation:**

- `admin-inventory` — Inventory management operations
- `abandoned-cart-reminder` — Scheduled job for cart recovery emails
- `submit-job-application` — Job application form submission

**Security & Admin:**

- `remove-admin-role` — Revoke admin role from user

### OG (Open Graph) API

- [api/og/product.ts](api/og/product.ts) — Dynamic Open Graph meta tags for product sharing (socials/messaging)

### Supabase Direct API Calls

The app makes direct Supabase REST API calls for:

- Product queries (search, filter, pagination)
- Cart management (add, update, delete items)
- Order viewing and creation
- Review creation and viewing
- User profile management
- Wishlist CRUD
- Order tracking (realtime)

---

## 3. DATABASE MODELS & SCHEMA

### Database Type

**PostgreSQL 17.6** via Supabase with Row-Level Security (RLS) enabled

### Core Tables

**User & Authentication:**

- `auth.users` (Supabase managed) — Auth user accounts
- `public.user_roles` — User role assignments (admin, employee roles)
- `public.user_profiles` — User profile data (name, phone, address)
- `public.user_2fa_settings` — 2FA configuration per user
- `public.user_addresses` — Saved shipping addresses

**Products & Inventory:**

- `public.products` — Product catalog (name, description, price, stock, category, images)
- `public.product_categories` — Product categories
- `public.product_variants` — Product variants (size, color, price adjustments)
- `public.inventory_logs` — Inventory change audit trail
- `public.product_collections` — Product groupings

**Orders & Transactions:**

- `public.orders` — Customer orders
- `public.order_items` — Line items per order
- `public.order_status_history` — Order status changes over time
- `public.order_shipments` — Shipping info per order
- `public.order_assignments` — Delivery staff assignments
- `public.payment_records` — Stripe payment records

**Reviews & Feedback:**

- `public.product_reviews` — Customer product reviews
- `public.review_moderation` — Review moderation history and status

**Sales & Promotions:**

- `public.discount_codes` — Promo codes (fixed/percentage, usage limits)
- `public.sale_events` — Sale campaign definitions
- `public.sale_products` — Products in sale event

**Customer Support:**

- `public.support_tickets` — Customer support tickets
- `public.ticket_messages` — Messages within tickets
- `public.returns` — Return requests
- `public.return_items` — Items in return

**Content & Communication:**

- `public.blog_posts` — Blog articles (title, content, author, published_at)
- `public.faqs` — FAQ entries
- `public.job_postings` — Career page job listings
- `public.job_applications` — Job applicant data
- `public.advertisements` — Banners and popup ads
- `public.email_templates` — Email template library
- `public.email_campaigns` — Email campaign tracking

**Store Configuration:**

- `public.store_settings` — Store configuration (name, socials, logo, contact info)
- `public.shipping_methods` — Shipping options (standard, express)
- `public.payment_settings` — Payment configuration

**Security & Audit:**

- `public.rate_limits` — Login attempt rate limiting
- `public.audit_logs` — Admin action audit trail

### Database Functions (PL/pgSQL)

**Discount & Checkout:**

- `apply_discount_code(p_code, p_order_amount)` — Validate and apply discount, atomically increment usage count
- `check_login_rate_limit(p_identifier, p_max_attempts, p_lockout_minutes)` — Check if user is rate-limited

**Inventory:**

- `atomic_inventory_update(p_product_id, p_quantity_change)` — Lock-based atomic stock updates
- `check_stock_availability(p_product_id, p_quantity)` — Verify stock before purchase
- `update_restock_status()` — Mark products as back-in-stock

**Order Processing:**

- Order creation, status updates, cancellation workflows

**User Management:**

- User role assignment and verification
- Admin privilege checks

### Row-Level Security (RLS) Policies

**Users Table:**

- Customers can only read their own profile
- Admins can read all

**Orders Table:**

- Customers can only read their own orders
- Delivery staff can read assigned orders
- Support can read any order (for customer service)
- Admins can read all

**Products Table:**

- Everyone can read published products
- Only product managers can write

**Reviews Table:**

- Customers can create/read/update their own reviews
- Admins can moderate any review

**Inventory Table:**

- Only warehouse staff can update stock
- Everyone can read current stock

---

## 4. AUTHENTICATION & AUTHORIZATION

### Authentication Methods

**Email/Password:**

- [src/pages/Auth.tsx](src/pages/Auth.tsx) — Email signup/login
- Supabase Auth handles password hashing and session management
- Password reset flow: [src/pages/ForgotPassword.tsx](src/pages/ForgotPassword.tsx)

**Google OAuth:**

- Configured via Google Cloud OAuth 2.0 (Client ID + Secret)
- Supabase Provider (Google) enabled
- Redirect URI: `https://ystppjnzvfewdbydsayu.supabase.co/auth/v1/callback`
- Frontend URLs: `http://localhost:5000` and `https://luxee-store.vercel.app`

**Two-Factor Authentication (2FA):**

1. **Email OTP:**
   - [src/components/EmailTwoFactorSetup.tsx](src/components/EmailTwoFactorSetup.tsx) — Setup UI
   - `send-2fa-code` edge function — Send 6-digit OTP via email
   - `verify-2fa-code` edge function — Verify code and issue session
   - Rate limited via `check-otp-rate-limit` function

2. **TOTP (Authenticator App):**
   - [src/components/TwoFactorSetup.tsx](src/components/TwoFactorSetup.tsx) — Setup UI
   - `toggle-2fa` edge function — Enable/disable TOTP

### Authorization & Role-Based Access Control (RBAC)

**Technology:** CASL (Client-side permissions) + Supabase RLS (Server-side enforcement)

**Role Hierarchy:**

```
Public (unauthenticated)
  ↓
Customer (authenticated user)
  ↓
Employee (role-specific)
  ├── Delivery
  ├── Warehouse
  ├── Support
  ├── Product Manager
  └── Content Creator
  ↓
Admin (full access)
```

**Ability Definitions:** [src/lib/abilities.ts](src/lib/abilities.ts)

| Role                | Permissions                                                    |
| ------------------- | -------------------------------------------------------------- |
| **Admin**           | Manage all resources (products, orders, users, settings, etc.) |
| **Delivery**        | Manage shipments, read orders, update order status             |
| **Warehouse**       | Manage inventory, read products, update stock levels           |
| **Support**         | Manage support tickets, read orders/users, handle refunds      |
| **Product Manager** | Manage products, collections, discounts, moderate reviews      |
| **Content Creator** | Manage content (blog, FAQs), update product descriptions       |
| **Employee**        | Read orders, products, inventory, users; update inventory      |
| **Customer**        | Read products, create orders, manage own profile/orders        |
| **Public**          | Read products, collections, discounts                          |

**CASL Implementation:**

- [src/contexts/AbilityContext.tsx](src/contexts/AbilityContext.tsx) — CASL ability instance provider
- [src/hooks/useAbility.ts](src/hooks/useAbility.ts) — Hook to access ability
- [src/components/admin/PermissionGuard.tsx](src/components/admin/PermissionGuard.tsx) — Render guard based on permissions
- [src/components/ProtectedRoute.tsx](src/components/ProtectedRoute.tsx) — Route guard for authenticated users
- [src/components/admin/ProtectedAdminRoute.tsx](src/components/admin/ProtectedAdminRoute.tsx) — Route guard for admins
- [src/components/admin/ProtectedRoleRoute.tsx](src/components/admin/ProtectedRoleRoute.tsx) — Route guard for specific roles

**Authentication Context:**

- [src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx) — Main auth provider (user, session, signOut, refreshSession)
- [src/contexts/AdminAuthContext.tsx](src/contexts/AdminAuthContext.tsx) — Admin role verification with 5-min cache

**Protected Pages:**

- Admin pages require `ProtectedAdminRoute` wrapper
- Employee pages require `ProtectedRoleRoute` wrapper
- Customer pages require `ProtectedRoute` wrapper

### Session Management

- Supabase SDK handles session persistence (httpOnly-like storage)
- Auto token refresh enabled
- PKCE flow for OAuth security
- Session invalidation on logout clears TanStack Query cache

---

## 5. EXTERNAL INTEGRATIONS

### Payment Processing

**Stripe:**

- Library: `stripe-js`
- Functions: [supabase/functions/stripe-checkout](supabase/functions/stripe-checkout), [supabase/functions/stripe-webhook](supabase/functions/stripe-webhook)
- Implements: Payment processing, webhook handling for payment confirmation
- Secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- Integration: [src/pages/Checkout.tsx](src/pages/Checkout.tsx) calls `stripe-checkout` edge function

### Email Delivery

**Resend:**

- Library: Resend API (called from edge functions)
- Functions: All email functions (send-order-confirmation, send-2fa-code, newsletter-subscribe, etc.)
- Secrets: `RESEND_API_KEY`
- Email templates: [src/pages/AdminEmailTemplates.tsx](src/pages/AdminEmailTemplates.tsx)
- Campaigns: [src/pages/AdminEmails.tsx](src/pages/AdminEmails.tsx)

### Caching & Rate Limiting

**Upstash Redis:**

- Library: `@upstash/redis`
- Functions: `get-products-cached`, rate limiting functions
- Use cases: Product caching, rate limit tracking, session caching
- Secrets: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

### Error Tracking

**Sentry:**

- Libraries: `@sentry/react`
- Configuration: [src/main.tsx](src/main.tsx), [src/lib/sentry.ts](src/lib/sentry.ts)
- Integrations: Error boundaries, performance monitoring, session replay
- Frontend DSN: `VITE_SENTRY_DSN` (Vercel env)
- Edge Function DSN: `SENTRY_DSN` (Supabase secret)

### Analytics

**Google Analytics:**

- Library: Google Tag Manager (via script in HTML)
- Hook: [src/hooks/usePageTracking.ts](src/hooks/usePageTracking.ts) — Page view events
- Events: Page views, custom events (product views, purchases)
- Tracking ID: Configured via Vercel environment

### Authentication (OAuth)

**Google:**

- Provider: Google Cloud OAuth 2.0
- Supabase Google Provider enabled
- Redirect flow handled by Supabase Auth

### Database & Backend

**Supabase:**

- PostgreSQL 17.6 database
- Auth (email/password, Google OAuth, 2FA)
- Storage (product images, user avatars)
- Realtime (live order status, inventory updates)
- Edge Functions (Deno TypeScript runtime)
- Secrets management

### Hosting

**Vercel:**

- Frontend hosting
- Environment variables management
- SPA rewrites (for client-side routing)
- Security headers configuration

### Utilities

**UI Libraries:**

- `shadcn/ui` — Component library (Radix primitives + Tailwind)
- `@radix-ui/*` — Low-level UI primitives
- `lucide-react` — Icon library

**Form & Validation:**

- `react-hook-form` — Form state management
- `@hookform/resolvers` — Form validation bridges
- `zod` — Schema validation

**State Management:**

- `@tanstack/react-query` — Server state management
- React Context + custom hooks — Client state

**UI/UX:**

- `framer-motion` — Animations
- `embla-carousel-react` — Carousels
- `react-helmet` — Dynamic head tags (SEO)
- `sonner` — Toast notifications
- `react-hot-toast` — Alternative toast (legacy)
- `recharts` — Charts for admin analytics

**Text Editing:**

- `@tiptap/react` — Rich text editor (admin blog)
- `dompurify` — HTML sanitization

**Utilities:**

- `date-fns` — Date manipulation
- `clsx` + `tailwind-merge` — CSS class management
- `input-otp` — OTP input component

---

## 6. CORE BUSINESS LOGIC

### Hooks (Business Logic)

**Cart Management:**

- [src/hooks/useCart.ts](src/hooks/useCart.ts) — Cart CRUD, guest/authenticated cart sync
- Optimistic updates for add/remove/quantity changes
- Persistent guest cart via localStorage

**Product Management:**

- [src/hooks/useProducts.ts](src/hooks/useProducts.ts) — Product listing with filters, pagination, sorting
- Filters: category, price range, availability, ratings, sizes
- Sorting: price, newest
- Infinite pagination support

- [src/hooks/useProductDetails.ts](src/hooks/useProductDetails.ts) — Single product data with reviews
- [src/hooks/useProductFilters.ts](src/hooks/useProductFilters.ts) — Filter state management
- [src/hooks/useInfiniteProducts.ts](src/hooks/useInfiniteProducts.ts) — Infinite scroll loading
- [src/hooks/useProductView.ts](src/hooks/useProductView.ts) — Recently viewed product tracking

**Order Management:**

- [src/hooks/useCheckout.ts](src/hooks/useCheckout.ts) — Checkout flow state (contact, shipping, payment)
- [src/hooks/useOrderTracking.ts](src/hooks/useOrderTracking.ts) — Customer order tracking
- [src/hooks/useAdminOrderTracking.ts](src/hooks/useAdminOrderTracking.ts) — Admin order management
- [src/hooks/useOrderNotifications.ts](src/hooks/useOrderNotifications.ts) — Realtime order status notifications
- [src/hooks/useEmployeeOrders.ts](src/hooks/useEmployeeOrders.ts) — Employee order visibility

**Authentication & Authorization:**

- [src/hooks/useAuthFlow.ts](src/hooks/useAuthFlow.ts) — Login, signup, password reset state
- [src/hooks/useAbility.ts](src/hooks/useAbility.ts) — CASL ability access

**Admin & Analytics:**

- [src/hooks/useAdminDashboardStats.ts](src/hooks/useAdminDashboardStats.ts) — Dashboard KPIs (revenue, orders, users)
- [src/hooks/useEmployeeDashboard.ts](src/hooks/useEmployeeDashboard.ts) — Employee dashboard metrics

**Favorites/Wishlist:**

- [src/hooks/useFavorites.ts](src/hooks/useFavorites.ts) — Wishlist CRUD with optimistic updates

**Utilities:**

- [src/hooks/useDebounce.ts](src/hooks/useDebounce.ts) — Debounce hook for search
- [src/hooks/usePagination.ts](src/hooks/usePagination.ts) — Page number and offset management
- [src/hooks/useVirtualization.ts](src/hooks/useVirtualization.ts) — Virtual scroll offset calculation
- [src/hooks/useRoutePreload.ts](src/hooks/useRoutePreload.ts) — Anticipatory route preloading
- [src/hooks/use-mobile.tsx](src/hooks/use-mobile.tsx) — Mobile breakpoint detection
- [src/hooks/useImagePreload.ts](src/hooks/useImagePreload.ts) — Priority image preloading
- [src/hooks/useRealtimeInventory.ts](src/hooks/useRealtimeInventory.ts) — Real-time inventory updates
- [src/hooks/usePageTracking.ts](src/hooks/usePageTracking.ts) — Google Analytics page events
- [src/hooks/useReturns.ts](src/hooks/useReturns.ts) — Return request management

### Services & Utilities

**Recommendation Engine:**

- [src/lib/recommendationEngine.ts](src/lib/recommendationEngine.ts) — AI-powered product recommendations
- Called by `get-recommendations` edge function
- Used in: [src/components/ProductRecommendations.tsx](src/components/ProductRecommendations.tsx), [src/components/SmartRelatedProducts.tsx](src/components/SmartRelatedProducts.tsx)

**Product Caching:**

- [src/lib/productCache.ts](src/lib/productCache.ts) — Product data caching strategy
- Upstash Redis integration
- Stale-while-revalidate pattern

**CSV Import/Export:**

- [src/lib/csvImport.ts](src/lib/csvImport.ts) — CSV parsing and validation for product bulk operations
- Used in: [src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx)

**Abilities & Permissions:**

- [src/lib/abilities.ts](src/lib/abilities.ts) — CASL ability definitions per role

**Analytics:**

- [src/lib/analytics.ts](src/lib/analytics.ts) — Google Analytics integration
- Events: page views, product views, purchases

**Auth Security:**

- [src/lib/authSecurity.ts](src/lib/authSecurity.ts) — CSRF protection, secure headers
- [src/lib/csrf.ts](src/lib/csrf.ts) — CSRF token generation and validation
- [src/lib/securityHeaders.ts](src/lib/securityHeaders.ts) — Security header configuration

**Structured Data (SEO):**

- [src/lib/structuredData.ts](src/lib/structuredData.ts) — JSON-LD schema generation
- [src/lib/structuredDataProduct.ts](src/lib/structuredDataProduct.ts) — Product schema
- Components: [src/components/ProductStructuredData.tsx](src/components/ProductStructuredData.tsx), [src/components/BlogPostSchema.tsx](src/components/BlogPostSchema.tsx), [src/components/OrganizationSchema.tsx](src/components/OrganizationSchema.tsx)

**Logging & Error Tracking:**

- [src/lib/logger.ts](src/lib/logger.ts) — Structured logging with Sentry integration

**Query Client:**

- [src/lib/queryClient.ts](src/lib/queryClient.ts) — TanStack Query configuration with stale-while-revalidate

**Storage (localStorage):**

- [src/lib/storage.ts](src/lib/storage.ts) — Typed localStorage utilities (guest cart, recently viewed, theme)

**Utilities:**

- [src/lib/utils.ts](src/lib/utils.ts) — `cn()`, `formatCurrency()`, error handling

**Constants:**

- [src/lib/constants.ts](src/lib/constants.ts) — App-wide magic numbers (pagination, shipping, cart limits, storage keys)

**Validation:**

- [src/lib/validation/schemas.ts](src/lib/validation/schemas.ts) — Zod schemas for forms
- [src/lib/validation/checkout.ts](src/lib/validation/checkout.ts) — Checkout form validation

### Contexts (State Management)

- [src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx) — User, session, auth methods
- [src/contexts/AdminAuthContext.tsx](src/contexts/AdminAuthContext.tsx) — Admin role cache (5 min)
- [src/contexts/AbilityContext.tsx](src/contexts/AbilityContext.tsx) — CASL ability instance
- [src/contexts/CartContext.tsx](src/contexts/CartContext.tsx) — Global cart state (legacy, superseded by useCart hook)
- [src/contexts/StoreSettingsContext.tsx](src/contexts/StoreSettingsContext.tsx) — Dynamic store config (name, socials)
- [src/contexts/ThemeContext.tsx](src/contexts/ThemeContext.tsx) — Dark/light theme toggle

---

## 7. UI COMPONENTS

### Component Organization

**Root Layout Components:**

- [src/App.tsx](src/App.tsx) — Main router with lazy-loaded pages
- [src/layouts/AdminLayout.tsx](src/layouts/AdminLayout.tsx) — Admin page wrapper
- [src/layouts/EmployeeLayout.tsx](src/layouts/EmployeeLayout.tsx) — Employee page wrapper

**Layout Components:**

- [src/components/Navigation.tsx](src/components/Navigation.tsx) — Main navigation (desktop + mobile responsive)
- [src/components/Footer.tsx](src/components/Footer.tsx) — Site footer
- [src/components/MobileBottomNav.tsx](src/components/MobileBottomNav.tsx) — Mobile sticky navigation bar
- [src/components/AccessibilityNav.tsx](src/components/AccessibilityNav.tsx) — Skip-to-content link
- [src/components/PageLoader.tsx](src/components/PageLoader.tsx) — Full-page loading spinner (Suspense fallback)

**Product Display:**

- [src/components/ProductCard.tsx](src/components/ProductCard.tsx) — Standard product card
- [src/components/MemoizedProductCard.tsx](src/components/MemoizedProductCard.tsx) — React.memo wrapper
- [src/components/DbProductCard.tsx](src/components/DbProductCard.tsx) — Product card with Supabase data
- [src/components/ProductGrid.tsx](src/components/ProductGrid.tsx) — Product grid container
- [src/components/VirtualizedProductGrid.tsx](src/components/VirtualizedProductGrid.tsx) — Virtualized grid for large catalogs
- [src/components/ProductSkeleton.tsx](src/components/ProductSkeleton.tsx) — Loading skeleton
- [src/components/ProductBadge.tsx](src/components/ProductBadge.tsx) — Sale/New/Featured badge
- [src/components/StockIndicator.tsx](src/components/StockIndicator.tsx) — Low stock / out of stock badge
- [src/components/OptimizedImage.tsx](src/components/OptimizedImage.tsx) — IntersectionObserver image with skeleton
- [src/components/LazyLoad.tsx](src/components/LazyLoad.tsx) — Generic IntersectionObserver lazy loader
- [src/components/QuickView.tsx](src/components/QuickView.tsx) — Product quick-view modal

**Product Details & Information:**

- [src/components/ProductFilters.tsx](src/components/ProductFilters.tsx) — Category, price, size filter panel
- [src/components/SearchBar.tsx](src/components/SearchBar.tsx) — Global search with debounce
- [src/components/Breadcrumbs.tsx](src/components/Breadcrumbs.tsx) — Navigation breadcrumbs
- [src/components/StarRating.tsx](src/components/StarRating.tsx) — Star rating display and input
- [src/components/ReviewForm.tsx](src/components/ReviewForm.tsx) — Submit product review
- [src/components/ReviewsList.tsx](src/components/ReviewsList.tsx) — Display product reviews
- [src/components/Pagination.tsx](src/components/Pagination.tsx) — Page number controls

**Home Page Sections:**

- [src/components/PromoBannerSlider.tsx](src/components/PromoBannerSlider.tsx) — Homepage rotating promo banners
- [src/components/BestDeals.tsx](src/components/BestDeals.tsx) — Discounted products section
- [src/components/NewArrivals.tsx](src/components/NewArrivals.tsx) — Latest products section
- [src/components/TrendingProducts.tsx](src/components/TrendingProducts.tsx) — Trending products carousel
- [src/components/SectionHeader.tsx](src/components/SectionHeader.tsx) — Titled section header with icon
- [src/components/HomeTrustBadges.tsx](src/components/HomeTrustBadges.tsx) — Trust signals (security, shipping)
- [src/components/FrequentlyBoughtTogether.tsx](src/components/FrequentlyBoughtTogether.tsx) — Product bundle suggestions
- [src/components/RelatedProducts.tsx](src/components/RelatedProducts.tsx) — Static related products
- [src/components/SmartRelatedProducts.tsx](src/components/SmartRelatedProducts.tsx) — ML-enhanced related products
- [src/components/ProductRecommendations.tsx](src/components/ProductRecommendations.tsx) — AI-powered recommendations
- [src/components/RecentlyViewedProducts.tsx](src/components/RecentlyViewedProducts.tsx) — Recently viewed widget
- [src/components/RecentlyViewed.tsx](src/components/RecentlyViewed.tsx) — Recently viewed strip

**Shopping & Checkout:**

- [src/components/CartBadge.tsx](src/components/CartBadge.tsx) — Cart item count badge
- [src/components/StickyAddToCart.tsx](src/components/StickyAddToCart.tsx) — Mobile sticky Add to Cart bar
- [src/components/PromoCodeInput.tsx](src/components/PromoCodeInput.tsx) — Checkout promo code field
- [src/components/checkout/ContactInformation.tsx](src/components/checkout/ContactInformation.tsx) — Checkout step 1
- [src/components/checkout/ShippingAddress.tsx](src/components/checkout/ShippingAddress.tsx) — Checkout step 2
- [src/components/checkout/SavedAddressSelector.tsx](src/components/checkout/SavedAddressSelector.tsx) — Address selection
- [src/components/checkout/DeliveryMethod.tsx](src/components/checkout/DeliveryMethod.tsx) — Shipping method selection
- [src/components/checkout/PaymentMethod.tsx](src/components/checkout/PaymentMethod.tsx) — Payment method selection
- [src/components/checkout/OrderSummary.tsx](src/components/checkout/OrderSummary.tsx) — Order total summary

**Order Tracking & Status:**

- [src/components/OrderTrackingBadge.tsx](src/components/OrderTrackingBadge.tsx) — Inline order status chip
- [src/components/SaleCountdown.tsx](src/components/SaleCountdown.tsx) — Countdown timer for sales

**Authentication:**

- [src/components/auth/Login2FAView.tsx](src/components/auth/Login2FAView.tsx) — 2FA login step UI
- [src/components/EmailTwoFactorSetup.tsx](src/components/EmailTwoFactorSetup.tsx) — Email OTP 2FA setup
- [src/components/TwoFactorSetup.tsx](src/components/TwoFactorSetup.tsx) — TOTP authenticator setup
- [src/components/ProtectedRoute.tsx](src/components/ProtectedRoute.tsx) — Route guard for authenticated users
- [src/components/ErrorBoundary.tsx](src/components/ErrorBoundary.tsx) — Error boundary with Sentry logging

**Modals & Popups:**

- [src/components/AdvertisementPopup.tsx](src/components/AdvertisementPopup.tsx) — Admin-managed promo popups
- [src/components/NewsletterPopup.tsx](src/components/NewsletterPopup.tsx) — Exit-intent newsletter modal
- [src/components/JobApplicationDialog.tsx](src/components/JobApplicationDialog.tsx) — Career page application modal

**Notifications & Status:**

- [src/components/NotificationProvider.tsx](src/components/NotificationProvider.tsx) — Push notification registration
- [src/components/NotificationPreferences.tsx](src/components/NotificationPreferences.tsx) — User notification settings UI
- [src/components/RealtimeIndicator.tsx](src/components/RealtimeIndicator.tsx) — Live connection status dot
- [src/components/ViewingIndicator.tsx](src/components/ViewingIndicator.tsx) — Real-time viewing count indicator

**Social & Sharing:**

- [src/components/SocialShare.tsx](src/components/SocialShare.tsx) — Share product on social media
- [src/components/SocialIcons.tsx](src/components/SocialIcons.tsx) — Facebook, Instagram, WhatsApp, X icons

**SEO & Metadata:**

- [src/components/SEOHead.tsx](src/components/SEOHead.tsx) — Dynamic head meta tags (react-helmet)
- [src/components/ProductStructuredData.tsx](src/components/ProductStructuredData.tsx) — JSON-LD for products
- [src/components/BlogPostSchema.tsx](src/components/BlogPostSchema.tsx) — JSON-LD for blog posts
- [src/components/OrganizationSchema.tsx](src/components/OrganizationSchema.tsx) — JSON-LD organization markup

**Utilities:**

- [src/components/EmptyState.tsx](src/components/EmptyState.tsx) — Generic empty state component
- [src/components/ThemeToggle.tsx](src/components/ThemeToggle.tsx) — Dark/light theme switcher
- [src/components/TrustBadges.tsx](src/components/TrustBadges.tsx) — Security/shipping trust badges

**Admin Components:**

- [src/components/admin/ProtectedAdminRoute.tsx](src/components/admin/ProtectedAdminRoute.tsx) — Route guard for admins
- [src/components/admin/ProtectedRoleRoute.tsx](src/components/admin/ProtectedRoleRoute.tsx) — Route guard for employee roles
- [src/components/admin/PermissionGuard.tsx](src/components/admin/PermissionGuard.tsx) — CASL-based render guard
- [src/components/admin/AdminCommandPalette.tsx](src/components/admin/AdminCommandPalette.tsx) — Global search palette for admins
- [src/components/admin/BulkEmailTool.tsx](src/components/admin/BulkEmailTool.tsx) — Admin bulk email sender
- [src/components/admin/OrderDetailsDialog.tsx](src/components/admin/OrderDetailsDialog.tsx) — Order detail modal
- [src/components/admin/DeliveryAssignmentDialog.tsx](src/components/admin/DeliveryAssignmentDialog.tsx) — Assign delivery staff
- [src/components/admin/DiscountCodeDialog.tsx](src/components/admin/DiscountCodeDialog.tsx) — Create/edit discount codes
- [src/components/admin/ProductDialog.tsx](src/components/admin/ProductDialog.tsx) — Create/edit products
- [src/components/admin/TableSkeleton.tsx](src/components/admin/TableSkeleton.tsx) — Loading skeleton for tables

**Admin Settings:**

- [src/components/admin/settings/](src/components/admin/settings/) — Store, payment, shipping settings

**Employee Components:**

- [src/components/employee/EmployeeNavigation.tsx](src/components/employee/EmployeeNavigation.tsx) — Employee-specific navigation

**UI Primitives (shadcn/ui):**

- [src/components/ui/](src/components/ui/) — Re-exported Radix UI components (Button, Dialog, Input, Select, etc.)

**Chat Component:**

- [src/components/chat/OrderChat.tsx](src/components/chat/OrderChat.tsx) — Per-order chat between customer and support

---

## 8. CONFIGURATION & ENVIRONMENT

### Build & Development Configuration

**Vite Configuration:** [vite.config.ts](vite.config.ts)

```
- Dev server: 0.0.0.0:5000
- PWA plugin enabled (auto-update)
- React + SWC compiler
- Component tagger (dev only)
- Workbox caching strategy (NetworkOnly for APIs, CacheFirst for images)
```

**PostCSS:** [postcss.config.js](postcss.config.js)

```
- Tailwind CSS
- Autoprefixer
```

**Tailwind Configuration:** [tailwind.config.ts](tailwind.config.ts)

```
- Theme: Amber/warm stone colors (luxury brand)
- Font families: Cormorant Garamond (display), Inter (sans)
- Custom colors via CSS variables (--primary, --accent, etc.)
- Dark mode support
```

**TypeScript:** [tsconfig.json](tsconfig.json)

```
- Target: ES2020
- Module resolution: bundler
- Strict null checks: false
- Path alias: @/* → src/*
```

**ESLint:** [eslint.config.js](eslint.config.js)

```
- Core: @eslint/js + TypeScript ESLint
- Rules: Mostly default (linting style enforcement)
```

### Environment Variables (Frontend)

**Vercel Environment Variables (prefixed `VITE_` for frontend bundling):**

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY` — Supabase anonymous key
- `VITE_SUPABASE_PROJECT_ID` — Project ID (for edge function URLs)
- `VITE_SENTRY_DSN` — Frontend error tracking DSN

**Development Sync from Vercel:**

```bash
npm run vercel:link
npm run env:sync          # Pulls all env vars to .env.local
npm run env:pull          # Pulls development env vars
npm run env:pull:preview  # Pulls preview env vars
npm run env:pull:production # Pulls production env vars
```

### Environment Variables (Edge Functions/Backend)

**Supabase Secrets (set via Supabase dashboard or CLI):**

- `RESEND_API_KEY` — Email delivery API key
- `STRIPE_SECRET_KEY` — Stripe secret key
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret
- `UPSTASH_REDIS_REST_URL` — Redis URL
- `UPSTASH_REDIS_REST_TOKEN` — Redis token
- `INTERNAL_FUNCTION_SECRET` — Internal edge function auth
- `ALLOWED_ORIGINS` — CORS whitelist
- `SITE_URL` — Application URL
- `SENTRY_DSN` — Backend error tracking DSN
- `ENVIRONMENT` — Deployment environment (development, staging, production)
- `DENO_ENV` — Deno environment flag

**Supabase-Managed Variables (automatic):**

- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_ANON_KEY` — Anonymous client key
- `SUPABASE_SERVICE_ROLE_KEY` — Service role key (server-only)

### Feature Flags & Store Configuration

**Dynamic Store Settings:** [src/contexts/StoreSettingsContext.tsx](src/contexts/StoreSettingsContext.tsx)

- Store name
- Logo URL
- Social media links (Facebook, Instagram, WhatsApp, X)
- Contact email/phone
- Stored in `store_settings` table (admin-managed)

### Security Headers

**Vercel Configuration:** [vercel.json](vercel.json)

```
Security Headers:
- X-Content-Type-Options: nosniff
- X-Frame-Options: SAMEORIGIN
- Referrer-Policy: strict-origin-when-cross-origin
- Strict-Transport-Security: max-age=63072000
- Content-Security-Policy: strict (inline scripts only from trusted sources)
- Permissions-Policy: deny most APIs (camera, geolocation, payment, etc.)

Rewrites:
- SPA fallback for client-side routing
- OG image generation for product social sharing
```

### PWA Configuration

**vite-plugin-pwa:**

- Manifest: App name, description, theme color, icons
- Workbox: Asset caching, offline support, auto-update
- Service worker: Auto-generated
- Shortcuts: Shop, Orders quick access

---

## 9. TESTING

**Status:** No test files present in codebase

**Test Infrastructure:** None (not configured)

**Potential Testing Areas** (if to be implemented):

- Unit tests: Hooks (useCart, useProducts), utilities, validation
- Integration tests: Auth flow, cart checkout, order creation
- E2E tests: Product browsing, purchase flow, admin operations
- Visual regression: Component snapshots (ProductCard, ReviewForm, etc.)

**Browser Testing:** Manual testing via dev server

**Deployment Testing:** Vercel preview deployments enable staging testing

---

## 10. DOCUMENTATION

### Operational Documentation (in `/docs`)

| File                                                                       | Purpose                                                  | Read Time |
| -------------------------------------------------------------------------- | -------------------------------------------------------- | --------- |
| [docs/README.md](docs/README.md)                                           | Index and navigation guide to all docs                   | 2-5 min   |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)                               | Full system design, tech stack, component/hook reference | 20-40 min |
| [docs/AUTH_QUICKSTART.md](docs/AUTH_QUICKSTART.md)                         | Quick Google OAuth setup checklist                       | 2-5 min   |
| [docs/Google_Auth_Setup.md](docs/Google_Auth_Setup.md)                     | Complete OAuth configuration and troubleshooting         | 10-20 min |
| [docs/DEVELOPMENTxDEPLOMENT.md](docs/DEVELOPMENTxDEPLOMENT.md)             | Local setup, build, deployment procedures                | 10-15 min |
| [docs/CSV_IMPORT_GUIDE.md](docs/CSV_IMPORT_GUIDE.md)                       | Product CSV import/export format and rules               | 5-10 min  |
| [docs/REVIEW_MODERATION_GUIDE.md](docs/REVIEW_MODERATION_GUIDE.md)         | Review moderation workflow and best practices            | 5-10 min  |
| [docs/LUXURY_UI_QUICK_REFERENCE.md](docs/LUXURY_UI_QUICK_REFERENCE.md)     | Design tokens, component classes, UI patterns            | 5-10 min  |
| [docs/Implementation_Plan.md](docs/Implementation_Plan.md)                 | Project roadmap and refactoring plan                     | —         |
| [docs/FEATURES.md](docs/FEATURES.md)                                       | Deep-dive technical documentation of 10 major features   | 30-60 min |
| [docs/MASTER_FEATURE_INVENTORY.md](docs/MASTER_FEATURE_INVENTORY.md)       | Complete catalog of 237+ features                        | —         |
| [docs/CODEBASE_INVENTORY.md](docs/CODEBASE_INVENTORY.md)                   | Detailed codebase analysis (this file)                   | —         |
| [docs/DOCUMENTATION_AUDIT_SUMMARY.md](docs/DOCUMENTATION_AUDIT_SUMMARY.md) | Audit findings and gap analysis                          | —         |
| [docs/SUPABASE_STORAGE_SETUP.md](docs/SUPABASE_STORAGE_SETUP.md)           | Supabase Storage setup for product images                | 10-15 min |

### Code Documentation

**JSDoc Comments:**

- Edge functions have detailed JSDoc headers
- Hook signatures documented with parameters and return types
- Component prop interfaces documented

**Inline Comments:**

- Security-critical code (RLS policies, auth flow) has inline explanations
- Complex business logic (discount application, inventory updates) explained
- Feature flags documented where applicable

**Type Definitions:**

- [src/integrations/supabase/types.ts](src/integrations/supabase/types.ts) — Auto-generated database types
- [src/types/](src/types/) folder (if exists) — Custom TypeScript interfaces

**README in Root:**

- [README.md](README.md) — (Not found, likely has one) Project overview

### Generated Documentation

**Supabase Migrations:**

- [supabase/migrations/](supabase/migrations/) — 40+ migration files documenting schema evolution
- Files are timestamped with descriptive names (e.g., `20260310100000_review_moderation_system.sql`)

### Examples & Assets

**Examples Folder:** [src/examples/](src/examples/) (if exists) — Sample code or component patterns

**Public Assets:**

- [public/manifest.json](public/manifest.json) — PWA manifest
- [public/robots.txt](public/robots.txt) — SEO robots directives
- [public/sitemap.xml](public/sitemap.xml) — SEO sitemap
- [public/google770ad9101bf070b7.html](public/google770ad9101bf070b7.html) — Google site verification

---

## SUMMARY

### Key Statistics

- **Pages:** 55+ (customer-facing + admin + employee dashboards)
- **Components:** 110+ (UI, layouts, admin, employee-specific)
- **Hooks:** 30 custom hooks (state, business logic, utilities)
- **Edge Functions:** 35+ Deno-based serverless functions
- **Database Tables:** 30+ with RLS policies
- **Roles:** 8 (public, customer, delivery, warehouse, support, product manager, content creator, admin)
- **Authentication Methods:** 3 (email/password, Google OAuth, 2FA with OTP + TOTP)
- **External Integrations:** 6 (Stripe, Resend, Upstash Redis, Sentry, Google Analytics, Google OAuth)

### Architecture Highlights

✅ **Unified Edge Architecture** — Frontend SPA + Backend edge functions  
✅ **Atomic Modularity** — Small, focused components and hooks  
✅ **Security-First** — Row-Level Security (RLS) + CASL + CSRF protection  
✅ **Performance-Optimized** — Lazy loading, code splitting, virtualization, caching  
✅ **Real-time Capable** — Supabase Realtime for live updates  
✅ **Scalable Admin** — Employee roles, permissions, role-based UI  
✅ **Comprehensive Docs** — Operational guides for all major features

### Next Steps for Master Feature Inventory

This inventory provides the complete foundation for your Master Feature Inventory. Consider organizing features by:

1. **User-facing features** (product browsing, cart, checkout, wishlist, tracking)
2. **Customer account features** (profile, addresses, 2FA, notifications)
3. **Admin features** (dashboards, product management, order management, employee management)
4. **Content features** (blog, FAQ, job postings, advertisements)
5. **Integration features** (payments, email, analytics, notifications)
6. **Technical features** (caching, RLS, realtime, error tracking)

---

**End of Codebase Inventory**
