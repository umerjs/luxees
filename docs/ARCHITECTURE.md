# LUXE Store — Architecture & System Design

> **Last Updated:** May 22, 2026  
> **Philosophy:** Atomic modularity, optimistic performance, absolute data integrity
> **When to read:** before refactors, new features, or backend/frontend boundary changes  
> **Read time:** 20-40 minutes

---

## Table of Contents

1. [Engineering Philosophy](#engineering-philosophy)
2. [Technology Stack](#technology-stack)
3. [Directory Structure](#directory-structure)
4. [Core Architecture Layers](#core-architecture-layers)
5. [Authentication & Authorization](#authentication--authorization)
6. [State Management](#state-management)
7. [Routing & Code Splitting](#routing--code-splitting)
8. [Pages Reference](#pages-reference)
9. [Components Reference](#components-reference)
10. [Hooks Reference](#hooks-reference)
11. [Edge Functions Reference](#edge-functions-reference)
12. [Database Schema Overview](#database-schema-overview)
13. [Performance Strategy](#performance-strategy)
14. [Security Architecture](#security-architecture)
15. [Design System](#design-system)
16. [Quick Reference](#quick-reference)

---

## Engineering Philosophy

LUXE is built on a "Unified Edge" architecture — the frontend is a fast, reactive SPA and all sensitive business logic is pushed to Supabase Edge Functions running at the network edge.

### Core Principles

**Reactive by Default**
React 19's Concurrent Mode enables non-blocking UI. Users get immediate feedback on cart actions, wishlist toggles, and search — with background synchronization keeping data accurate.

**Server State as the Source of Truth**
TanStack Query manages all server data with stale-while-revalidate caching. No manual loading state management. No duplicate fetch calls. Cache is shared across components.

**Security at the Database Layer**
Row-Level Security (RLS) in PostgreSQL enforces access control at the row level — even if frontend code has a bug, users cannot read another user's orders, profile, or favorites.

**Permission-Aware UI**
CASL provides client-side RBAC. UI elements (buttons, tabs, menu items) are hidden or disabled based on the user's role before any server request is made.

**Explicit Failures**
Errors are logged to Sentry and shown to users. Silent fallbacks are avoided. When a Supabase call fails, the UI shows a meaningful state rather than an empty screen.

---

## Technology Stack

### Frontend

| Technology      | Version    | Purpose                                 |
| --------------- | ---------- | --------------------------------------- | --- | ------------ | ------ | ------------ | --- | --------------- | ------ | --------------------------- |
| React           | 19         | UI framework (Concurrent Mode)          |
| TypeScript      | 5 (strict) | Type safety                             |
| Vite + SWC      | latest     | Build tool and dev server               |
| Tailwind CSS    | 3.4.17     | Utility-first styling                   |
| shadcn/ui       | latest     | Component library (Radix UI primitives) |
| Framer Motion   | latest     | Animations and transitions              |
| TanStack Query  | latest     | Server state management                 |
| React Router    | latest     | Client-side routing                     |
| React Hook Form | latest     | Form state management                   |
| Zod             | latest     | Schema validation                       |
| CASL            | latest     | Client-side permissions                 |
| Tiptap          | latest     | Rich text editor for admin              | \n  | Lucide React | latest | Icon library | \n  | vite-plugin-pwa | latest | Progressive Web App support |

### Backend & Services

| Service          | Purpose                                                      |
| ---------------- | ------------------------------------------------------------ |
| Supabase         | PostgreSQL database, Auth, Storage, Realtime, Edge Functions |
| Upstash Redis    | Distributed caching and rate limiting                        |
| Stripe           | Payment processing                                           |
| Resend           | Transactional and bulk email delivery                        |
| Sentry           | Error tracking and performance monitoring                    |
| Google Analytics | Page view tracking                                           |
| Vercel           | Hosting and CDN                                              |

### Build Tooling

| Tool    | Purpose                              |
| ------- | ------------------------------------ |
| PostCSS | Tailwind and autoprefixer processing |
| ESLint  | Code linting                         |

### Configuration Boundaries

- Frontend build-time config comes from Vercel `VITE_*` variables.
- Edge Function runtime secrets are stored in Supabase secrets.
- Supabase reserved variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are provided by Supabase runtime.

---

## Directory Structure

```
/
├── src/
│   ├── App.tsx                         # Root router with lazy-loaded routes
│   ├── main.tsx                        # Entry point (Sentry, QueryClient, PWA)
│   ├── index.css                       # Tailwind directives + amber theme CSS vars
│   │
│   ├── components/
│   │   ├── ui/                         # shadcn/ui primitives (Button, Dialog, Input, etc.)
│   │   ├── admin/                      # Admin-only components
│   │   │   ├── settings/               # StoreSettings, PaymentSettings, ShippingSettings
│   │   │   ├── AdminCommandPalette     # Global search palette for admin
│   │   │   ├── BulkEmailTool           # Admin bulk email sender
│   │   │   ├── DeliveryAssignmentDialog
│   │   │   ├── DiscountCodeDialog
│   │   │   ├── ImageUploader           # Single image upload
│   │   │   ├── ImageUploadManager      # Multi-image gallery manager
│   │   │   ├── OrderDetailsDialog
│   │   │   ├── PermissionGuard         # CASL-based render guard
│   │   │   ├── ProductDialog
│   │   │   ├── ProtectedAdminRoute     # Route guard for admin
│   │   │   ├── ProtectedRoleRoute      # Route guard for employee roles
│   │   │   └── TableSkeleton
│   │   ├── auth/
│   │   │   └── Login2FAView            # 2FA login step UI
│   │   ├── checkout/
│   │   │   ├── ContactInformation
│   │   │   ├── DeliveryMethod
│   │   │   ├── OrderSummary
│   │   │   ├── PaymentMethod
│   │   │   ├── SavedAddressSelector
│   │   │   └── ShippingAddress
│   │   ├── chat/
│   │   │   └── OrderChat               # Per-order chat
│   │   ├── employee/
│   │   │   └── EmployeeNavigation
│   │   │
│   │   ├── AccessibilityNav            # Skip-to-content link
│   │   ├── AdvertisementPopup          # Promo popup from admin-managed ads
│   │   ├── AuthGateRoute               # Route guard for auth gates (2FA, etc.)
│   │   ├── BestDeals                   # Home section — discounted products
│   │   ├── BlogPostSchema              # JSON-LD for blog posts
│   │   ├── Breadcrumbs
│   │   ├── CartBadge                   # Header cart count
│   │   ├── DbProductCard               # Product card (Supabase data source)
│   │   ├── EmailTwoFactorSetup         # Email OTP 2FA setup flow
│   │   ├── EmptyState                  # Generic empty state component
│   │   ├── ErrorBoundary               # Catches render errors, reports to Sentry
│   │   ├── Footer                      # Site footer (warm stone design)
│   │   ├── FrequentlyBoughtTogether    # Product bundle suggestions
│   │   ├── HomeTrustBadges             # Trust signals on homepage
│   │   ├── JobApplicationDialog        # Career page application modal
│   │   ├── LazyLoad                    # IntersectionObserver lazy loader
│   │   ├── MemoizedProductCard         # React.memo wrapper for ProductCard
│   │   ├── MobileBottomNav             # Mobile sticky navigation bar
│   │   ├── Navigation                  # Main site navigation
│   │   ├── NewArrivals                 # Home section — latest products
│   │   ├── NewsletterPopup             # Exit-intent newsletter modal
│   │   ├── NotificationPreferences     # Per-user notification settings UI
│   │   ├── NotificationProvider        # Push notification registration
│   │   ├── OptimizedImage              # IntersectionObserver image with skeleton
│   │   ├── OrderTrackingBadge          # Inline order status chip
│   │   ├── OrganizationSchema          # JSON-LD organization markup
│   │   ├── PageLoader                  # Full-page loading spinner
│   │   ├── Pagination                  # Page number controls
│   │   ├── ProductBadge                # Sale / New / Featured badge chip
│   │   ├── ProductCard                 # Standard product card
│   │   ├── ProductFilters              # Category, price, size filter panel
│   │   ├── ProductGrid                 # Product grid container
│   │   ├── ProductRecommendations      # AI-powered recommendation widget
│   │   ├── ProductSkeleton             # Loading skeleton for product cards
│   │   ├── ProductStructuredData       # JSON-LD for product pages
│   │   ├── PromoBannerSlider           # Homepage rotating promo banners
│   │   ├── PromoCodeInput              # Checkout promo code field
│   │   ├── ProtectedRoute              # Route guard for authenticated users
│   │   ├── QuickView                   # Product quick-view modal
│   │   ├── RealtimeIndicator           # Live connection status dot
│   │   ├── RecentlyViewed              # Recently viewed product strip
│   │   ├── RecentlyViewedProducts      # Extended recently viewed widget
│   │   ├── RelatedProducts             # Static related products section
│   │   ├── ReviewForm                  # Submit a product review
│   │   ├── ReviewsList                 # Display product reviews
│   │   ├── SaleCountdown               # Countdown timer for sale events
│   │   ├── SearchBar                   # Global search with debounce
│   │   ├── SectionHeader               # Titled section header with icon
│   │   ├── SEOHead                     # Dynamic <head> meta tags
│   │   ├── SmartRelatedProducts        # ML-enhanced related products
│   │   ├── SocialIcons                 # Facebook, Instagram, WhatsApp, X icons
│   │   ├── SocialShare                 # Share product on social media
│   │   ├── StarRating                  # Star rating display and input
│   │   ├── StickyAddToCart             # Mobile sticky Add to Cart bar
│   │   ├── StockIndicator              # Low stock / out of stock badge
│   │   ├── ThemeToggle                 # Dark/light theme switcher
│   │   ├── TrendingProducts            # Trending products carousel
│   │   ├── TrustBadges                 # Security/shipping trust badges
│   │   ├── TwoFactorSetup              # TOTP authenticator setup flow
│   │   ├── ViewingIndicator            # Real-time viewer count
│   │   └── VirtualizedProductGrid      # Virtualized grid for large catalogs
│   │
│   ├── contexts/
│   │   ├── AuthContext.tsx             # Supabase auth, session, user
│   │   ├── AdminAuthContext.tsx        # Admin role check with 5-min cache
│   │   ├── AbilityContext.tsx          # CASL ability instance
│   │   ├── AuthGateContext.tsx         # Auth gate for 2FA/status checks
│   │   ├── CartContext.tsx             # Legacy cart state
│   │   ├── StoreSettingsContext.tsx    # Dynamic store config
│   │   └── ThemeContext.tsx            # Dark/light theme
│   │
│   ├── hooks/
│   │   ├── useAbility.ts              # CASL ability access
│   │   ├── useAdminDashboardStats.ts  # Admin analytics data
│   │   ├── useAdminOrderTracking.ts   # Admin order management
│   │   ├── useAdminProducts.ts        # Admin product CRUD
│   │   ├── useAuth.ts                 # Auth context access hook
│   │   ├── useAuthFlow.ts             # Login / signup / 2FA flow state
│   │   ├── useCart.ts                 # Cart state (guest + authenticated)
│   │   ├── useCheckout.ts             # Checkout state, shipping methods
│   │   ├── useDebounce.ts             # Debounce value hook
│   │   ├── useEmployeeDashboard.ts    # Employee dashboard data
│   │   ├── useEmployeeOrders.ts       # Orders visible to employee roles
│   │   ├── useFavorites.ts            # Wishlist CRUD with optimistic updates
│   │   ├── useImagePreload.ts         # Priority image preloading queue
│   │   ├── useInfiniteProducts.ts     # Infinite scroll product loading
│   │   ├── use-mobile.tsx             # Breakpoint detection hook
│   │   ├── useOrderNotifications.ts   # Realtime order status notifications
│   │   ├── useOrderTracking.ts        # Customer order tracking
│   │   ├── usePageTracking.ts         # Google Analytics page view events
│   │   ├── usePagination.ts           # Page number and offset management
│   │   ├── useProductDetails.ts       # Single product with reviews
│   │   ├── useProductFilters.ts       # Filter state (price, size, category)
│   │   ├── useProductImages.ts        # Product image management
│   │   ├── useProductRealtime.ts      # Real-time product updates
│   │   ├── useProducts.ts             # Product list with filters
│   │   ├── useProductView.ts          # Recently viewed tracking
│   │   ├── useRealtimeInventory.ts    # Real-time inventory updates
│   │   ├── useRealtimeSubscription.ts # Generic real-time subscription
│   │   ├── useReturns.ts              # Return request management
│   │   ├── useRoutePreload.ts         # Anticipatory route preloading
│   │   ├── use-toast.ts               # Toast notification hook
│   │   └── useVirtualization.ts       # Virtual scroll offset calculation
│   │
│   ├── pages/
│   │   ├── employee/
│   │   │   ├── ContentCreatorDashboard
│   │   │   ├── Dashboard.tsx
│   │   │   ├── DeliveryDashboard.tsx
│   │   │   ├── EmployeeCustomers.tsx
│   │   │   ├── EmployeeInventory.tsx
│   │   │   ├── EmployeeOrders.tsx
│   │   │   ├── ProductManagerDashboard.tsx
│   │   │   ├── SupportDashboard.tsx
│   │   │   └── WarehouseDashboard.tsx
│   │   │
│   │   ├── Index.tsx                   # Homepage
│   │   ├── Products.tsx                # Product listing with filters
│   │   ├── ProductDetail.tsx           # Product detail page
│   │   ├── NewArrivals.tsx             # New arrivals listing
│   │   ├── Sale.tsx                    # Sale page with countdown
│   │   ├── Search.tsx                  # Search results page
│   │   ├── Cart.tsx                    # Cart page
│   │   ├── Checkout.tsx                # Multi-step checkout
│   │   ├── OrderSuccess.tsx            # Post-purchase confirmation
│   │   ├── OrderHistory.tsx            # Customer order history
│   │   ├── TrackOrder.tsx              # Order tracking
│   │   ├── Wishlist.tsx                # Customer wishlist
│   │   ├── Auth.tsx                    # Login and sign-up page
│   │   ├── ForgotPassword.tsx          # Password reset request
│   │   ├── Profile.tsx                 # Account profile
│   │   ├── AccountSettings.tsx         # Settings (password, 2FA, notifications)
│   │   ├── AddressOnboarding.tsx       # First-time address setup
│   │   ├── Returns.tsx                 # Return request form
│   │   ├── Blog.tsx                    # Blog listing
│   │   ├── BlogPost.tsx                # Single blog post
│   │   ├── FAQ.tsx                     # FAQ accordion
│   │   ├── Careers.tsx                 # Job listings
│   │   ├── ShippingInfo.tsx            # Shipping info (PKR/Pakistan)
│   │   ├── SizeGuide.tsx               # Size chart
│   │   ├── Contact.tsx                 # Contact form
│   │   ├── AboutUs.tsx                 # About page
│   │   ├── PrivacyPolicy.tsx           # Privacy policy
│   │   ├── Terms.tsx                   # Terms and conditions
│   │   ├── Unsubscribe.tsx             # Newsletter unsubscribe
│   │   ├── NotFound.tsx                # 404 page
│   │   │
│   │   ├── AdminAuth.tsx               # Admin login
│   │   ├── AdminDashboard.tsx          # Admin overview
│   │   ├── AdminProducts.tsx           # Product management
│   │   ├── AdminInventory.tsx          # Inventory management
│   │   ├── AdminCategories.tsx         # Category management
│   │   ├── AdminOrders.tsx             # Order management
│   │   ├── AdminReturns.tsx            # Returns processing
│   │   ├── AdminDiscountCodes.tsx      # Promo codes and sales
│   │   ├── AdminSale.tsx               # Sale event management
│   │   ├── AdminEmployees.tsx          # Employee management
│   │   ├── AdminUsers.tsx              # Customer user management
│   │   ├── AdminReviews.tsx            # Review moderation
│   │   ├── AdminBlog.tsx               # Blog post editor (Tiptap)
│   │   ├── AdminFAQ.tsx                # FAQ management
│   │   ├── AdminJobPostings.tsx        # Job listing management
│   │   ├── AdminJobApplications.tsx    # Applicant tracking
│   │   ├── AdminAdvertisements.tsx     # Banner and popup ads
│   │   ├── AdminEmails.tsx             # Email campaign management
│   │   ├── AdminEmailTemplates.tsx     # Email template editor
│   │   ├── AdminMessages.tsx           # Customer message inbox
│   │   ├── AdminAbandonedCarts.tsx     # Abandoned cart tracking
│   │   ├── AdminAnalytics.tsx          # Extended analytics
│   │   └── AdminAccountSettings.tsx    # Admin account settings
│   │
│   ├── integrations/supabase/
│   │   ├── client.ts                   # Supabase client initialization
│   │   └── types.ts                    # Auto-generated database types
│   │
│   ├── layouts/
│   │   ├── AdminLayout.tsx             # Admin panel layout with sidebar
│   │   └── EmployeeLayout.tsx          # Employee dashboard layout
│   │
│   ├── types/
│   │   ├── admin.ts                    # Admin-related types
│   │   ├── api.ts                      # API response types
│   │   ├── blog.ts                     # Blog types
│   │   ├── cart.ts                     # Cart types
│   │   ├── database.ts                # Database row types
│   │   ├── form.ts                     # Form-related types
│   │   ├── index.ts                    # Re-export barrel
│   │   ├── order.ts                    # Order types
│   │   ├── product.ts                  # Product types
│   │   └── user.ts                     # User/profile types
│   │
│   └── lib/
│       ├── api/
│       │   ├── apiClient.ts            # Unified API client
│       │   └── index.ts                # API re-exports
│       ├── validation/
│       │   ├── checkout.ts             # Checkout Zod schemas
│       │   ├── index.ts                # Validation re-exports
│       │   └── schemas.ts              # General Zod schemas
│       ├── abilities.ts                # CASL ability definitions
│       ├── analytics.ts                # Google Analytics helpers
│       ├── authGate.ts                 # Auth gate logic
│       ├── authProviders.ts            # Auth provider helpers
│       ├── authSecurity.ts             # Auth security utilities
│       ├── constants.ts                # App-wide constants
│       ├── csrf.ts                     # CSRF token utilities
│       ├── csvImport.ts                # CSV parsing/validation
│       ├── domUtils.ts                 # DOM utilities
│       ├── invokeEdgeFunction.ts       # Edge function invoker
│       ├── logger.ts                   # Structured logger (Sentry)
│       ├── productCache.ts             # Redis caching strategy
│       ├── productStorage.ts           # Supabase Storage helpers
│       ├── queryClient.ts              # TanStack Query config
│       ├── recommendationEngine.ts     # Recommendation algorithm
│       ├── securityHeaders.ts          # Security header helpers
│       ├── sentry.ts                   # Sentry initialization
│       ├── storage.ts                  # localStorage utilities
│       ├── structuredData.ts           # JSON-LD helpers
│       ├── structuredDataProduct.ts    # Product JSON-LD
│       ├── supabase.ts                 # Supabase admin client
│       ├── typography.ts               # Typography utilities
│       └── utils.ts                    # cn(), formatCurrency(), etc.
│
├── supabase/
│   └── functions/                      # Deno edge functions
│       ├── _shared/                    # Shared runtime helpers
│       ├── auth/                       # 2FA, verification functions
│       ├── email/                      # Transactional email functions
│       ├── payment/                    # Stripe functions
│       ├── admin/                      # Admin utility functions
│       └── product/                    # Product/inventory functions
│
├── public/                             # Static assets
├── api/                                # OG image generation
├── .github/workflows/                  # CI/CD pipelines
├── postcss.config.js                   # Tailwind + autoprefixer
├── tailwind.config.ts                  # Tailwind content paths and theme
├── tsconfig.json                       # TypeScript config
├── vite.config.ts                      # Vite config (PWA, code splitting)
└── vercel.json                         # SPA rewrites and security headers
```

---

## Core Architecture Layers

### 1. Presentation Layer

`/src/components` and `/src/pages`

React components organized by domain. Pages are route-level (one per URL). Components are reusable pieces. All pages are lazy-loaded via `React.lazy()` with a `<PageLoader>` Suspense fallback.

### 2. State Management Layer

`/src/contexts` and `/src/hooks`

- **AuthContext** — Wraps Supabase auth. Provides `user`, `session`, `isAuthenticated`, `signOut`, `refreshSession`
- **AdminAuthContext** — Verifies admin role with a 5-minute cache in sessionStorage. Provides `isAdmin`
- **AbilityContext** — CASL ability instance built from the current user's role
- **StoreSettingsContext** — Provides dynamic store config from the `store_settings` table

Custom hooks encapsulate all business logic. Components stay presentation-only.

### 3. Data Access Layer

`/src/integrations/supabase` and `/src/lib`

All data fetching goes through TanStack Query hooks that call the Supabase client. No raw `fetch` calls in components.

### 4. Edge Layer

`/supabase/functions`

Deno-based serverless functions for sensitive operations: payment processing, 2FA, email delivery, inventory management, role management.

---

## Authentication & Authorization

### Auth Flow

```
User submits credentials
  → Supabase Auth validates
  → Session token stored (httpOnly-like via Supabase SDK)
  → AuthContext provides user/session to all components
  → Admin role checked in user_roles table (cached 5 min)
  → CASL ability instance built from role
  → Routes and UI elements conditionally rendered
```

### 2FA

Two parallel 2FA methods are supported:

1. **Email OTP** — 6-digit code sent via `send-2fa-code` edge function, verified by `verify-2fa-code`
2. **TOTP** — Standard authenticator app (Google Authenticator, Authy) via `TwoFactorSetup` component

### Role Hierarchy

```
Public (unauthenticated)
  └── Customer (authenticated)
        └── Employee (role-specific operations)
              └── Admin (full access)
```

Employee sub-roles: `delivery`, `warehouse`, `support`, `product_manager`, `content_creator`

---

## State Management

### Server State (TanStack Query)

```ts
// Standard pattern
const { data, isLoading, error } = useQuery({
  queryKey: ["products", filters],
  queryFn: () => supabase.from("products").select("*").match(filters),
  staleTime: 1000 * 60 * 5, // 5 minutes
});
```

### Optimistic Updates

Cart and wishlist operations update the UI instantly, then sync with the server in the background. If the server call fails, the UI reverts.

### Realtime

Supabase Realtime channels are used for:

- Order status updates (customer and admin views)
- Inventory changes
- Wishlist sync across browser tabs

---

## Routing & Code Splitting

All routes in `App.tsx` use `React.lazy()`:

```tsx
const ProductDetail = lazy(() => import("@/pages/ProductDetail"));
```

Route guards:

- `<ProtectedRoute>` — requires `isAuthenticated`
- `<ProtectedAdminRoute>` — requires `isAdmin`
- `<ProtectedRoleRoute role="delivery">` — requires specific employee role

Route preloading: `useRoutePreload` hook starts loading adjacent route bundles on link hover.

---

## Pages Reference

### Customer-Facing Pages

| Page              | Route               | Auth Required |
| ----------------- | ------------------- | ------------- |
| Index             | `/`                 | No            |
| Products          | `/products`         | No            |
| ProductDetail     | `/products/:id`     | No            |
| NewArrivals       | `/new-arrivals`     | No            |
| Sale              | `/sale`             | No            |
| Search            | `/search`           | No            |
| Cart              | `/cart`             | No            |
| Checkout          | `/checkout`         | Yes           |
| OrderSuccess      | `/order-success`    | Yes           |
| OrderHistory      | `/orders`           | Yes           |
| TrackOrder        | `/track-order`      | No            |
| Wishlist          | `/wishlist`         | Yes           |
| Auth              | `/auth`             | No            |
| ForgotPassword    | `/forgot-password`  | No            |
| Profile           | `/profile`          | Yes           |
| AccountSettings   | `/account-settings` | Yes           |
| AddressOnboarding | `/address-setup`    | Yes           |
| Returns           | `/returns`          | Yes           |
| Blog              | `/blog`             | No            |
| BlogPost          | `/blog/:slug`       | No            |
| FAQ               | `/faq`              | No            |
| Careers           | `/careers`          | No            |
| ShippingInfo      | `/shipping`         | No            |
| SizeGuide         | `/size-guide`       | No            |
| Contact           | `/contact`          | No            |
| AboutUs           | `/about`            | No            |
| PrivacyPolicy     | `/privacy`          | No            |
| Terms             | `/terms`            | No            |
| Unsubscribe       | `/unsubscribe`      | No            |
| NotFound          | `*`                 | No            |

### Admin Pages (all require admin role)

| Page                 | Route                    |
| -------------------- | ------------------------ |
| AdminDashboard       | `/admin`                 |
| AdminProducts        | `/admin/products`        |
| AdminCategories      | `/admin/categories`      |
| AdminOrders          | `/admin/orders`          |
| AdminReturns         | `/admin/returns`         |
| AdminDiscountCodes   | `/admin/discounts`       |
| AdminSale            | `/admin/sale`            |
| AdminEmployees       | `/admin/employees`       |
| AdminUsers           | `/admin/users`           |
| AdminReviews         | `/admin/reviews`         |
| AdminBlog            | `/admin/blog`            |
| AdminFAQ             | `/admin/faq`             |
| AdminJobPostings     | `/admin/jobs`            |
| AdminJobApplications | `/admin/applications`    |
| AdminAdvertisements  | `/admin/ads`             |
| AdminEmails          | `/admin/emails`          |
| AdminEmailTemplates  | `/admin/email-templates` |
| AdminMessages        | `/admin/messages`        |
| AdminAbandonedCarts  | `/admin/abandoned-carts` |
| AdminAnalytics       | `/admin/analytics`       |
| AdminAccountSettings | `/admin/settings`        |

### Employee Pages

| Page                    | Route                       | Role               |
| ----------------------- | --------------------------- | ------------------ |
| Dashboard               | `/employee`                 | Any employee       |
| EmployeeOrders          | `/employee/orders`          | support, warehouse |
| EmployeeInventory       | `/employee/inventory`       | warehouse          |
| EmployeeCustomers       | `/employee/customers`       | support            |
| DeliveryDashboard       | `/employee/delivery`        | delivery           |
| WarehouseDashboard      | `/employee/warehouse`       | warehouse          |
| SupportDashboard        | `/employee/support`         | support            |
| ProductManagerDashboard | `/employee/product-manager` | product_manager    |
| ContentCreatorDashboard | `/employee/content-creator` | content_creator    |

---

## Components Reference

### Key Shared Components

| Component                       | Purpose                                                    |
| ------------------------------- | ---------------------------------------------------------- |
| `Navigation`                    | Top nav with search, cart, wishlist, account links         |
| `Footer`                        | Site footer (warm stone, amber accents, newsletter, links) |
| `PageLoader`                    | Full-page spinner used as Suspense fallback                |
| `ProtectedRoute`                | Redirects unauthenticated users to `/auth`                 |
| `ErrorBoundary`                 | Catches render errors and reports to Sentry                |
| `SEOHead`                       | Sets `<title>`, meta description, OG tags, canonical       |
| `ProductCard` / `DbProductCard` | Product card (static / Supabase-sourced)                   |
| `MemoizedProductCard`           | `React.memo` wrapped product card for lists                |
| `VirtualizedProductGrid`        | Virtual scroll grid for 50+ products                       |
| `ProductFilters`                | Category, price range, size, sort filter panel             |
| `SearchBar`                     | Debounced global search input                              |
| `PromoCodeInput`                | Promo code field with `formatCurrency()` min-order display |
| `SectionHeader`                 | Section title with icon, subtitle, and "view all" link     |

---

## Hooks Reference

| Hook                     | Returns                                                                   |
| ------------------------ | ------------------------------------------------------------------------- |
| `useCart`                | `cartItems`, `addToCart`, `removeFromCart`, `updateQuantity`, `cartTotal` |
| `useCheckout`            | `shippingMethods`, `selectedMethod`, `placeOrder`, checkout state         |
| `useFavorites`           | `favorites`, `toggleFavorite`, `isFavorite`                               |
| `useProducts`            | Filtered, paginated product list                                          |
| `useInfiniteProducts`    | Infinite scroll product list                                              |
| `useProductDetails`      | Single product with variants and reviews                                  |
| `useOrderTracking`       | Order status and timeline for a customer                                  |
| `useAdminOrderTracking`  | All orders with filters for admin                                         |
| `useAdminDashboardStats` | Revenue, order count, top products                                        |
| `useAuthFlow`            | Login, signup, 2FA step management                                        |
| `useVirtualization`      | Scroll offset and visible range for virtual lists                         |
| `useImagePreload`        | Priority queue for preloading images                                      |
| `useDebounce`            | Debounced value (used for search)                                         |
| `useRoutePreload`        | Preload adjacent route bundle on hover                                    |
| `usePageTracking`        | Fire Google Analytics pageview on route change                            |
| `useAuth`                | Auth context access hook                                                  |
| `useAbility`             | CASL ability access                                                       |
| `use-mobile`             | Mobile breakpoint detection                                               |
| `useProductFilters`      | Filter state management (category, price, size)                           |
| `useProductView`         | Recently viewed tracking                                                  |
| `useProductImages`       | Product image management (upload, delete, reorder)                        |
| `useEmployeeDashboard`   | Employee dashboard metrics and KPIs                                       |
| `useEmployeeOrders`      | Orders visible to specific employee roles                                 |
| `useOrderNotifications`  | Realtime order status push notifications                                  |
| `usePagination`          | Page number and offset management                                         |
| `useRealtimeInventory`   | Real-time inventory level subscriptions                                   |
| `useRealtimeSubscription`| Generic real-time Supabase subscription hook                              |
| `useAdminProducts`       | Admin product CRUD operations                                             |
| `useReturns`             | Return request management                                                 |
| `use-product-realtime`   | Real-time product data updates                                            |

---

## Edge Functions Reference

Located in `supabase/functions/`. Deployed to Supabase as Deno serverless functions.

| Function                    | Method    | Purpose                                  |
| --------------------------- | --------- | ---------------------------------------- |
| `stripe-checkout`           | POST      | Create Stripe checkout session           |
| `stripe-webhook`            | POST      | Handle Stripe payment events             |
| `verify-stripe-payment`     | POST      | Verify payment before order creation     |
| `send-2fa-code`             | POST      | Generate and send email OTP              |
| `verify-2fa-code`           | POST      | Verify TOTP or email OTP                 |
| `check-2fa-status`          | GET       | Check if 2FA is enabled for user         |
| `toggle-2fa`                | POST      | Enable or disable 2FA                    |
| `check-otp-rate-limit`      | POST      | Rate limit OTP requests                  |
| `check-rate-limit`          | POST      | General rate limiter (Upstash Redis)     |
| `send-order-confirmation`   | POST      | Send transactional order email           |
| `send-email-verification`   | POST      | Send account email verification          |
| `send-password-reset`       | POST      | Send password reset link                 |
| `send-contact-email`        | POST      | Forward contact form submission          |
| `send-welcome-email`        | POST      | New user welcome email                   |
| `send-lockout-notification` | POST      | Account lockout alert                    |
| `send-bulk-email`           | POST      | Admin bulk email campaign                |
| `newsletter-subscribe`      | POST      | Add email to newsletter list             |
| `newsletter-unsubscribe`    | POST      | Remove email from newsletter             |
| `get-recommendations`       | POST      | AI-powered product recommendations       |
| `get-products-cached`       | GET       | Products from Upstash Redis cache        |
| `get-dashboard-stats`       | GET       | Admin analytics aggregation              |
| `get-admin-users`           | GET       | User list for admin                      |
| `manage-employee-role`      | POST      | Assign or revoke employee role           |
| `remove-admin-role`         | POST      | Remove admin role from user              |
| `verify-admin`              | POST      | Verify caller has admin role             |
| `hire-applicant`            | POST      | Mark job applicant as hired              |
| `submit-job-application`    | POST      | Handle career form submission            |
| `import_map.json`           | —         | Deno import map for shared deps          |
| `admin-products`            | GET       | Admin product list (server-side)         |
| `admin-inventory`           | GET       | Inventory levels (server-side)           |
| `abandoned-cart-reminder`   | Scheduled | Send reminder emails for abandoned carts |

---

## Database Schema Overview

### Core Tables

| Table                      | Key Columns                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `products`                 | `id`, `name`, `price`, `sale_price`, `stock`, `category_id`, `stripe_enabled`, `images[]` |
| `categories`               | `id`, `name`, `slug`, `parent_id`                                                         |
| `orders`                   | `id`, `user_id`, `status`, `total`, `shipping_method`, `payment_method`                   |
| `order_items`              | `order_id`, `product_id`, `quantity`, `price`                                             |
| `profiles`                 | `id` (user_id), `full_name`, `avatar_url`, `phone`                                        |
| `addresses`                | `user_id`, `line1`, `city`, `province`, `postal_code`, `is_default`                       |
| `user_roles`               | `user_id`, `role`                                                                         |
| `favorites`                | `user_id`, `product_id`                                                                   |
| `reviews`                  | `product_id`, `user_id`, `rating`, `body`, `approved`                                     |
| `discount_codes`           | `code`, `type`, `value`, `minimum_purchase`, `max_uses`, `expires_at`                     |
| `shipping_methods`         | `name`, `price`, `estimated_days`, `is_active`                                            |
| `store_settings`           | `key`, `value` (key-value config store)                                                   |
| `blog_posts`               | `slug`, `title`, `body`, `author_id`, `published_at`                                      |
| `faqs`                     | `question`, `answer`, `category`, `order`                                                 |
| `job_postings`             | `title`, `department`, `type`, `description`, `is_active`                                 |
| `job_applications`         | `job_id`, `name`, `email`, `resume_url`, `status`                                         |
| `advertisements`           | `title`, `image_url`, `link`, `placement`, `is_active`                                    |
| `newsletter_subscribers`   | `email`, `subscribed_at`, `is_active`                                                     |
| `email_campaigns`          | `subject`, `body`, `sent_at`, `recipient_count`                                           |
| `notification_preferences` | `user_id`, `email_orders`, `email_promotions`, `push_enabled`                             |
| `abandoned_cart_emails`    | `user_id`, `cart_snapshot`, `email_sent_at`                                               |

---

## Performance Strategy

### Code Splitting

All pages are lazy-loaded. Each route is a separate JS chunk. Initial bundle only contains the router, contexts, and shared components.

### Image Loading

`OptimizedImage` uses IntersectionObserver. Images load when within 200px of the viewport. The `useImagePreload` hook queues priority images (above-fold product images) for instant loading.

### Virtual Scrolling

`VirtualizedProductGrid` renders only the product cards visible in the viewport. For catalogs with 50+ items this reduces DOM nodes by 80%+.

### Memoization

`MemoizedProductCard` uses `React.memo` to prevent re-renders when the parent re-renders with the same product data.

### Caching

- TanStack Query caches product data for 5 minutes (stale-while-revalidate)
- Upstash Redis caches expensive aggregation queries server-side
- Admin role check cached in sessionStorage for 5 minutes

### Debouncing

Search input uses `useDebounce(value, 300)` to avoid a query on every keystroke.

---

## Security Architecture

### Database Layer

- Row-Level Security (RLS) on all user-owned tables
- Users can only `SELECT` their own rows in `orders`, `profiles`, `favorites`, `addresses`
- Admin access enforced via `user_roles` table check in RLS policies

### Application Layer

- CASL abilities built per-role — UI guards prevent rendering restricted elements
- Protected routes redirect before any component renders
- Admin role cached but re-verified on sensitive operations

### Input Validation

- All forms validated with Zod schemas before submission
- Server-side validation in edge functions for critical operations

### Rate Limiting

- OTP requests rate-limited via `check-otp-rate-limit` (Upstash Redis)
- General API rate limiting via `check-rate-limit` edge function

### Content Security

- DOMPurify sanitizes user-submitted HTML (reviews, blog previews)
- Content Security Policy header set in `vercel.json`
- HSTS, X-Frame-Options, X-Content-Type-Options headers enabled

---

## Design System

### Theme: Cozy 2025

All CSS custom properties are defined in `src/index.css` as HSL values.

| Token        | Color               | Usage                          |
| ------------ | ------------------- | ------------------------------ |
| Primary      | Amber 500/600       | Buttons, links, icons, accents |
| Secondary    | Orange 500          | Gradients, hover states        |
| Background   | Stone 50 / Amber 50 | Page and card backgrounds      |
| Surface      | White               | Cards, inputs, dialogs         |
| Text primary | Stone 800           | Headings, body                 |
| Text muted   | Stone 500           | Captions, labels               |
| Border       | Stone 200           | Dividers, input borders        |
| Error        | Red 500/600         | Error messages, delete actions |

### Rules

- Never use pink, purple, violet, rose, or fuchsia in storefront components
- Rose/red is acceptable only for error states and destructive actions
- All monetary values through `formatCurrency()` — currency is PKR

### shadcn/ui

Components configured in `components.json` with:

- Style: `default`
- Base color: `stone`
- CSS variables mode

---

## Quick Reference

### Find Any File

```bash
# Find by name
git ls-files | grep ProductCard

# Find by content
rg "formatCurrency" src/
```

### Common File Locations

| What                    | Where                                   |
| ----------------------- | --------------------------------------- |
| Supabase client         | `src/integrations/supabase/client.ts`   |
| Database types          | `src/integrations/supabase/types.ts`    |
| Auth context            | `src/contexts/AuthContext.tsx`          |
| Admin auth context      | `src/contexts/AdminAuthContext.tsx`     |
| CASL abilities          | `src/lib/abilities.ts`                  |
| Currency util           | `src/lib/utils.ts` → `formatCurrency()` |
| Route config            | `src/App.tsx`                           |
| Theme variables         | `src/index.css`                         |
| Tailwind config         | `tailwind.config.ts`                    |
| PostCSS config          | `postcss.config.js`                     |
| Vite config             | `vite.config.ts`                        |
| Vercel config           | `vercel.json`                           |
| TypeScript config       | `tsconfig.json`                         |
| Supabase config         | `supabase/config.toml`                  |
| Edge functions          | `supabase/functions/`                   |
| DB migrations           | `supabase/migrations/`                  |
| PWA manifest            | `public/manifest.json`                  |
| Editor settings         | `.vscode/settings.json`                 |
| CI/CD workflows         | `.github/workflows/`                    |
| OG image API            | `api/og/product.ts`                     |

### Adding a New Page

1. Create `src/pages/MyPage.tsx`
2. Add `const MyPage = lazy(() => import("@/pages/MyPage"))` in `App.tsx`
3. Add `<Route path="/my-page" element={<MyPage />} />` (wrap with guard if needed)
4. Add a link in `Navigation.tsx` or `Footer.tsx` if needed

### Adding a New Admin Page

1. Create `src/pages/AdminMyFeature.tsx`
2. Add lazy import and route in `App.tsx` inside `<ProtectedAdminRoute>`
3. Add to admin sidebar in `AdminLayout` (if it exists) or `AdminDashboard` nav

---

> © 2026 Umer Memon. All Rights Reserved.
