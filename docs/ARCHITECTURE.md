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
├── .github
│   └── workflows
│       ├── ci.yml
│       └── deploy-functions.yml
├── api
│   └── og
│       └── product.ts
├── docs
│   ├── ARCHITECTURE.md
│   ├── AUTH_QUICKSTART.md
│   ├── CODEBASE_INVENTORY.md
│   ├── CSV_IMPORT_GUIDE.md
│   ├── DEVELOPMENTxDEPLOMENT.md
│   ├── DOCUMENTATION_AUDIT_SUMMARY.md
│   ├── FEATURES.md
│   ├── Google_Auth_Setup.md
│   ├── Implementation_Plan.md
│   ├── LICENSE
│   ├── LUXURY_UI_QUICK_REFERENCE.md
│   ├── MASTER_FEATURE_INVENTORY.md
│   ├── README.md
│   ├── REVIEW_MODERATION_GUIDE.md
│   ├── SECURITY
│   └── SUPABASE_STORAGE_SETUP.md
├── public
│   ├── android-chrome-192x192.png
│   ├── android-chrome-512x512.png
│   ├── apple-touch-icon.png
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   ├── favicon.ico
│   ├── google770ad9101bf070b7.html
│   ├── manifest.json
│   ├── og-image.jpg
│   ├── placeholder.svg
│   ├── robots.txt
│   ├── site.webmanifest
│   └── sitemap.xml
├── scratch
├── src
│   ├── admin
│   │   └── components
│   ├── assets
│   │   ├── hero-banner.jpg
│   │   ├── product-1.jpg
│   │   ├── product-2.jpg
│   │   └── product-3.jpg
│   ├── components
│   │   ├── admin
│   │   │   ├── settings
│   │   │   │   ├── PaymentSettings.tsx
│   │   │   │   ├── ShippingSettings.tsx
│   │   │   │   └── StoreSettings.tsx
│   │   │   ├── AdminCommandPalette.tsx
│   │   │   ├── BulkEmailTool.tsx
│   │   │   ├── DeliveryAssignmentDialog.tsx
│   │   │   ├── DiscountCodeDialog.tsx
│   │   │   ├── ImageUploadManager.tsx
│   │   │   ├── ImageUploader.tsx
│   │   │   ├── OrderDetailsDialog.tsx
│   │   │   ├── PermissionGuard.tsx
│   │   │   ├── ProductDialog.tsx
│   │   │   └── TableSkeleton.tsx
│   │   ├── auth
│   │   │   └── Login2FAView.tsx
│   │   ├── chat
│   │   │   └── OrderChat.tsx
│   │   ├── checkout
│   │   │   ├── ContactInformation.tsx
│   │   │   ├── DeliveryMethod.tsx
│   │   │   ├── OrderSummary.tsx
│   │   │   ├── PaymentMethod.tsx
│   │   │   ├── SavedAddressSelector.tsx
│   │   │   └── ShippingAddress.tsx
│   │   ├── employee
│   │   │   └── EmployeeNavigation.tsx
│   │   ├── shared
│   │   │   ├── feedback
│   │   │   ├── form
│   │   │   └── product
│   │   ├── ui
│   │   │   ├── LuxurySelect.tsx
│   │   │   ├── SearchInput.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── accordion.tsx
│   │   │   ├── alert-dialog.tsx
│   │   │   ├── alert.tsx
│   │   │   ├── aspect-ratio.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── breadcrumb.tsx
│   │   │   ├── button.tsx
│   │   │   ├── calendar.tsx
│   │   │   ├── card.tsx
│   │   │   ├── carousel.tsx
│   │   │   ├── chart.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── collapsible.tsx
│   │   │   ├── command.tsx
│   │   │   ├── context-menu.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── drawer.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── form.tsx
│   │   │   ├── hover-card.tsx
│   │   │   ├── input-otp.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── loading.tsx
│   │   │   ├── menubar.tsx
│   │   │   ├── navigation-menu.tsx
│   │   │   ├── pagination.tsx
│   │   │   ├── popover.tsx
│   │   │   ├── progress.tsx
│   │   │   ├── radio-group.tsx
│   │   │   ├── resizable.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── select.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── sheet.tsx
│   │   │   ├── sidebar.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── slider.tsx
│   │   │   ├── sonner.tsx
│   │   │   ├── switch.tsx
│   │   │   ├── table.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── toast.tsx
│   │   │   ├── toaster.tsx
│   │   │   ├── toggle-group.tsx
│   │   │   ├── toggle.tsx
│   │   │   ├── tooltip.tsx
│   │   │   └── use-toast.ts
│   │   ├── AccessibilityNav.tsx
│   │   ├── AdvertisementPopup.tsx
│   │   ├── BestDeals.tsx
│   │   ├── BlogPostSchema.tsx
│   │   ├── Breadcrumbs.tsx
│   │   ├── CartBadge.tsx
│   │   ├── DbProductCard.tsx
│   │   ├── EmailTwoFactorSetup.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── Footer.tsx
│   │   ├── HomeTrustBadges.tsx
│   │   ├── JobApplicationDialog.tsx
│   │   ├── LazyLoad.tsx
│   │   ├── MobileBottomNav.tsx
│   │   ├── Navigation.tsx
│   │   ├── NewsletterPopup.tsx
│   │   ├── NotificationPreferences.tsx
│   │   ├── NotificationProvider.tsx
│   │   ├── OptimizedImage.tsx
│   │   ├── OrderTrackingBadge.tsx
│   │   ├── OrganizationSchema.tsx
│   │   ├── PageLoader.tsx
│   │   ├── Pagination.tsx
│   │   ├── ProductBadge.tsx
│   │   ├── ProductFilters.tsx
│   │   ├── ProductGrid.tsx
│   │   ├── ProductRecommendations.tsx
│   │   ├── ProductSkeleton.tsx
│   │   ├── ProductStructuredData.tsx
│   │   ├── PromoBannerSlider.tsx
│   │   ├── PromoCodeInput.tsx
│   │   ├── QuickView.tsx
│   │   ├── RealtimeIndicator.tsx
│   │   ├── ReviewForm.tsx
│   │   ├── ReviewsList.tsx
│   │   ├── RouteGuard.tsx
│   │   ├── SEOHead.tsx
│   │   ├── SaleCountdown.tsx
│   │   ├── SearchBar.tsx
│   │   ├── SectionHeader.tsx
│   │   ├── SocialIcons.tsx
│   │   ├── SocialShare.tsx
│   │   ├── StarRating.tsx
│   │   ├── StickyAddToCart.tsx
│   │   ├── StockIndicator.tsx
│   │   ├── ThemeToggle.tsx
│   │   ├── TrustBadges.tsx
│   │   ├── TwoFactorSetup.tsx
│   │   ├── ViewingIndicator.tsx
│   │   ├── VirtualizedProductGrid.tsx
│   │   └── luxury.ts
│   ├── contexts
│   │   ├── AbilityContext.tsx
│   │   ├── AuthContext.tsx
│   │   ├── CartContext.tsx
│   │   ├── StoreSettingsContext.tsx
│   │   └── ThemeContext.tsx
│   ├── examples
│   │   └── LuxuryUIExamples.tsx
│   ├── features
│   │   ├── auth
│   │   │   ├── components
│   │   │   └── hooks
│   │   ├── product
│   │   │   ├── components
│   │   │   └── hooks
│   │   └── recommendations
│   ├── hooks
│   │   ├── use-mobile.tsx
│   │   ├── use-toast.ts
│   │   ├── useAbility.ts
│   │   ├── useAdminDashboardStats.ts
│   │   ├── useAdminOrderTracking.ts
│   │   ├── useAdminOrders.ts
│   │   ├── useAdminProducts.ts
│   │   ├── useAdminUsers.ts
│   │   ├── useAuth.ts
│   │   ├── useAuthFlow.ts
│   │   ├── useCart.ts
│   │   ├── useCheckout.ts
│   │   ├── useDebounce.ts
│   │   ├── useEmployeeDashboard.ts
│   │   ├── useEmployeeOrders.ts
│   │   ├── useFavorites.ts
│   │   ├── useImagePreload.ts
│   │   ├── useInfiniteProducts.ts
│   │   ├── useOrderNotifications.ts
│   │   ├── useOrderTracking.ts
│   │   ├── usePageTracking.ts
│   │   ├── usePagination.ts
│   │   ├── useProductDetails.ts
│   │   ├── useProductFilters.ts
│   │   ├── useProductImages.ts
│   │   ├── useProductRealtime.ts
│   │   ├── useProductView.ts
│   │   ├── useProducts.ts
│   │   ├── useRealtimeInventory.ts
│   │   ├── useRealtimeSubscription.ts
│   │   ├── useReturns.ts
│   │   ├── useRoutePreload.ts
│   │   └── useVirtualization.ts
│   ├── integrations
│   │   └── supabase
│   │       ├── client.ts
│   │       └── types.ts
│   ├── layouts
│   │   ├── AdminLayout.tsx
│   │   └── EmployeeLayout.tsx
│   ├── lib
│   │   ├── api
│   │   │   ├── apiClient.ts
│   │   │   └── index.ts
│   │   ├── auth
│   │   ├── errors
│   │   ├── validation
│   │   │   ├── checkout.ts
│   │   │   ├── index.ts
│   │   │   └── schemas.ts
│   │   ├── abilities.ts
│   │   ├── analytics.ts
│   │   ├── authGate.ts
│   │   ├── authProviders.ts
│   │   ├── authSecurity.ts
│   │   ├── constants.ts
│   │   ├── csrf.ts
│   │   ├── csvImport.ts
│   │   ├── domUtils.ts
│   │   ├── errors.ts
│   │   ├── invokeEdgeFunction.ts
│   │   ├── logger.ts
│   │   ├── queryClient.ts
│   │   ├── recommendationEngine.ts
│   │   ├── securityHeaders.ts
│   │   ├── sentry.ts
│   │   ├── storage.ts
│   │   ├── structuredData.ts
│   │   ├── structuredDataProduct.ts
│   │   ├── supabase.ts
│   │   ├── typography.ts
│   │   └── utils.ts
│   ├── pages
│   │   ├── employee
│   │   │   ├── ContentCreatorDashboard.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── DeliveryDashboard.tsx
│   │   │   ├── EmployeeCustomers.tsx
│   │   │   ├── EmployeeInventory.tsx
│   │   │   ├── EmployeeOrders.tsx
│   │   │   ├── ProductManagerDashboard.tsx
│   │   │   ├── SupportDashboard.tsx
│   │   │   └── WarehouseDashboard.tsx
│   │   ├── AboutUs.tsx
│   │   ├── AccountSettings.tsx
│   │   ├── AddressOnboarding.tsx
│   │   ├── AdminAbandonedCarts.tsx
│   │   ├── AdminAccountSettings.tsx
│   │   ├── AdminAdvertisements.tsx
│   │   ├── AdminAnalytics.tsx
│   │   ├── AdminAuth.tsx
│   │   ├── AdminBlog.tsx
│   │   ├── AdminCategories.tsx
│   │   ├── AdminDashboard.tsx
│   │   ├── AdminDiscountCodes.tsx
│   │   ├── AdminEmailTemplates.tsx
│   │   ├── AdminEmails.tsx
│   │   ├── AdminEmployees.tsx
│   │   ├── AdminFAQ.tsx
│   │   ├── AdminInventory.tsx
│   │   ├── AdminJobApplications.tsx
│   │   ├── AdminJobPostings.tsx
│   │   ├── AdminMessages.tsx
│   │   ├── AdminOrders.tsx
│   │   ├── AdminProducts.tsx
│   │   ├── AdminReturns.tsx
│   │   ├── AdminReviews.tsx
│   │   ├── AdminSale.tsx
│   │   ├── AdminUsers.tsx
│   │   ├── Auth.tsx
│   │   ├── Blog.tsx
│   │   ├── BlogPost.tsx
│   │   ├── Careers.tsx
│   │   ├── Cart.tsx
│   │   ├── Checkout.tsx
│   │   ├── Contact.tsx
│   │   ├── FAQ.tsx
│   │   ├── ForgotPassword.tsx
│   │   ├── Index.tsx
│   │   ├── NewArrivals.tsx
│   │   ├── NotFound.tsx
│   │   ├── OrderHistory.tsx
│   │   ├── OrderSuccess.tsx
│   │   ├── PrivacyPolicy.tsx
│   │   ├── ProductDetail.tsx
│   │   ├── Products.tsx
│   │   ├── Profile.tsx
│   │   ├── Returns.tsx
│   │   ├── Sale.tsx
│   │   ├── Search.tsx
│   │   ├── ShippingInfo.tsx
│   │   ├── SizeGuide.tsx
│   │   ├── Terms.tsx
│   │   ├── TrackOrder.tsx
│   │   ├── Unsubscribe.tsx
│   │   └── Wishlist.tsx
│   ├── types
│   │   ├── admin.ts
│   │   ├── api.ts
│   │   ├── blog.ts
│   │   ├── cart.ts
│   │   ├── database.ts
│   │   ├── form.ts
│   │   ├── index.ts
│   │   ├── order.ts
│   │   ├── product.ts
│   │   └── user.ts
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── supabase
│   ├── .temp
│   │   ├── cli-latest
│   │   ├── gotrue-version
│   │   ├── linked-project.json
│   │   ├── pooler-url
│   │   ├── postgres-version
│   │   ├── project-ref
│   │   ├── rest-version
│   │   ├── storage-migration
│   │   └── storage-version
│   ├── functions
│   │   ├── _shared
│   │   │   ├── authHelper.ts
│   │   │   ├── authProviders.ts
│   │   │   ├── cors.ts
│   │   │   ├── errorHandler.ts
│   │   │   ├── logger.ts
│   │   │   ├── otp.ts
│   │   │   ├── rateLimit.ts
│   │   │   ├── redis.ts
│   │   │   ├── schemas.ts
│   │   │   ├── sentry.ts
│   │   │   ├── templates.ts
│   │   │   └── withValidation.ts
│   │   ├── abandoned-cart-reminder
│   │   │   └── index.ts
│   │   ├── admin-inventory
│   │   │   └── index.ts
│   │   ├── admin-products
│   │   │   └── index.ts
│   │   ├── check-2fa-status
│   │   │   └── index.ts
│   │   ├── check-otp-rate-limit
│   │   │   └── index.ts
│   │   ├── check-rate-limit
│   │   │   └── index.ts
│   │   ├── checkout
│   │   │   └── index.ts
│   │   ├── get-admin-users
│   │   │   └── index.ts
│   │   ├── get-dashboard-stats
│   │   │   └── index.ts
│   │   ├── get-products-cached
│   │   │   └── index.ts
│   │   ├── get-recommendations
│   │   │   └── index.ts
│   │   ├── hire-applicant
│   │   │   └── index.ts
│   │   ├── manage-employee-role
│   │   │   └── index.ts
│   │   ├── newsletter-subscribe
│   │   │   └── index.ts
│   │   ├── newsletter-unsubscribe
│   │   │   └── index.ts
│   │   ├── remove-admin-role
│   │   │   └── index.ts
│   │   ├── resolve-auth-gate
│   │   │   └── index.ts
│   │   ├── send-2fa-code
│   │   │   └── index.ts
│   │   ├── send-bulk-email
│   │   │   └── index.ts
│   │   ├── send-contact-email
│   │   │   └── index.ts
│   │   ├── send-email-verification
│   │   │   └── index.ts
│   │   ├── send-lockout-notification
│   │   │   └── index.ts
│   │   ├── send-order-confirmation
│   │   │   ├── _templates
│   │   │   │   ├── order-confirmation.tsx
│   │   │   │   ├── order-delivered.tsx
│   │   │   │   ├── order-shipped.tsx
│   │   │   │   └── welcome.tsx
│   │   │   └── index.ts
│   │   ├── send-password-reset
│   │   │   └── index.ts
│   │   ├── send-review-notification
│   │   │   └── index.ts
│   │   ├── send-welcome-email
│   │   │   └── index.ts
│   │   ├── stripe-checkout
│   │   │   └── index.ts
│   │   ├── stripe-webhook
│   │   │   └── index.ts
│   │   ├── submit-job-application
│   │   │   └── index.ts
│   │   ├── toggle-2fa
│   │   │   └── index.ts
│   │   ├── verify-2fa-code
│   │   │   └── index.ts
│   │   ├── verify-admin
│   │   │   └── index.ts
│   │   ├── verify-email-code
│   │   │   └── index.ts
│   │   ├── verify-password-reset
│   │   │   └── index.ts
│   │   ├── verify-stripe-payment
│   │   │   └── index.ts
│   │   ├── ambient.d.ts
│   │   ├── deno.json
│   │   ├── deno.lock
│   │   ├── import_map.json
│   │   └── tsconfig.json
│   ├── migrations
│   │   ├── 20260101124543_remix_migration_from_pg_dump.sql
│   │   ├── 20260101160956_f890b3b5-19e0-43d9-86c9-c485ee0f33e0.sql
│   │   ├── 20260101162629_ac40821b-a5ef-483a-ad9e-76ba1c7aff2c.sql
│   │   ├── 20260103101934_745ced30-1aca-498f-ae8a-406d0bbf9a04.sql
│   │   ├── 20260111073810_f56ebf4a-c534-43af-8dc3-4ade0b069e5d.sql
│   │   ├── 20260111073838_ddaff41a-5575-45b5-97b7-a044d7b51f4a.sql
│   │   ├── 20260120210000_email_template_premium.sql
│   │   ├── 20260123154107_f31439fc-4037-454f-ab16-ecc4e890b9b8.sql
│   │   ├── 20260123154515_57d79dd3-9dd5-4d52-90ef-e2befebf4de0.sql
│   │   ├── 20260123155138_3722f1b1-f4e4-49d0-992c-d4d9aef1da32.sql
│   │   ├── 20260123161330_6351579e-2c14-4f1a-8f3e-9c66ef699c7e.sql
│   │   ├── 20260124195338_0f002c8f-529b-43d3-9e96-d603ef10c189.sql
│   │   ├── 20260126094723_fb3f9e8f-1d44-4653-907f-328ae119da90.sql
│   │   ├── 20260126150000_add_restock_function.sql
│   │   ├── 20260126160000_harden_rls_policies.sql
│   │   ├── 20260203000000_add_last_email_verified_at.sql
│   │   ├── 20260203000001_add_employee_roles.sql
│   │   ├── 20260203000002_create_order_assignments.sql
│   │   ├── 20260203000003_employee_rls_policies.sql
│   │   ├── 20260203000004_support_tickets_and_seeding.sql
│   │   ├── 20260204112133_9eaacd41-487f-4308-ab3a-be12937a4250.sql
│   │   ├── 20260204183000_settings_tables.sql
│   │   ├── 20260204190000_sale_tables.sql
│   │   ├── 20260206094141_bcac459c-04d1-4b3e-bdb5-e71662273f50.sql
│   │   ├── 20260207090218_3b623717-3820-427e-aaeb-d766c1a7dedf.sql
│   │   ├── 20260207090230_ca7f893e-31ef-4b22-8304-2d42fe19e08a.sql
│   │   ├── 20260207100000_ensure_rls_enabled.sql
│   │   ├── 20260212123349_atomic_inventory_updates.sql
│   │   ├── 20260213140500_fix_product_category_relation.sql
│   │   ├── 20260213153000_fix_reviews_relationships.sql
│   │   ├── 20260224000000_security_hardening.sql
│   │   ├── 20260225000000_audit_fixes.sql
│   │   ├── 20260301083158_a738c35e-6e25-4407-8803-7f8809f37cc9.sql
│   │   ├── 20260301083209_3a13d141-5448-4612-b150-2a851c685164.sql
│   │   ├── 20260306131649_ce6e6487-865d-4410-9155-ad5c0405a674.sql
│   │   ├── 20260308090932_bf5796e0-a80a-48bb-b5f2-874928cc5a5a.sql
│   │   ├── 20260308092638_ea803e66-082e-4bdf-9f64-fb0a57574d69.sql
│   │   ├── 20260308103435_b57dcf75-c4b5-49ba-8c36-2a5b8aa39426.sql
│   │   ├── 20260310000000_atomic_stock_update_function.sql
│   │   ├── 20260310100000_review_moderation_system.sql
│   │   ├── 20260331000000_fix_security_advisor.sql
│   │   ├── 20260520000000_fix_auth_lockout_rpc.sql
│   │   ├── 20260520000001_fix_failed_login_timestamp_column.sql
│   │   ├── 20260521000000_auth_gate.sql
│   │   ├── 20260521000001_skip_onboarding_and_otp_hardening.sql
│   │   ├── 20260521000002_user_2fa_code_hash.sql
│   │   ├── 20260521000003_last_2fa_verified_at.sql
│   │   ├── 20260521000004_fix_has_role_active_check.sql
│   │   ├── 20260521000005_product_images_cascade.sql
│   │   ├── 20260521000006_product_category_foreign_key.sql
│   │   ├── 20260522000000_storage_bucket_setup.sql
│   │   ├── 20260522000001_add_main_image_to_product_images.sql
│   │   ├── 20260523000000_admin_products_schema.sql
│   │   ├── 20260523000001_storage_bucket_rebuild.sql
│   │   ├── 20260524000000_add_product_images_unique_constraint.sql
│   │   ├── 20260525000000_fix_auth_gate_trust.sql
│   │   ├── 20260526000000_add_performance_indexes.sql
│   │   ├── 20260527000000_consolidate_auth_and_performance.sql
│   │   └── 20260528000000_fix_get_dashboard_stats.sql
│   ├── .gitignore
│   └── config.toml
├── .gitignore
├── .npmrc
├── .replit
├── bun.lock
├── components.json
├── deno.lock
├── eslint.config.js
├── index.html
├── package-lock.json
├── package.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
├── vite-env.d.ts
└── vite.config.ts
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

| Hook                      | Returns                                                                   |
| ------------------------- | ------------------------------------------------------------------------- |
| `useCart`                 | `cartItems`, `addToCart`, `removeFromCart`, `updateQuantity`, `cartTotal` |
| `useCheckout`             | `shippingMethods`, `selectedMethod`, `placeOrder`, checkout state         |
| `useFavorites`            | `favorites`, `toggleFavorite`, `isFavorite`                               |
| `useProducts`             | Filtered, paginated product list                                          |
| `useInfiniteProducts`     | Infinite scroll product list                                              |
| `useProductDetails`       | Single product with variants and reviews                                  |
| `useOrderTracking`        | Order status and timeline for a customer                                  |
| `useAdminOrderTracking`   | All orders with filters for admin                                         |
| `useAdminDashboardStats`  | Revenue, order count, top products                                        |
| `useAuthFlow`             | Login, signup, 2FA step management                                        |
| `useVirtualization`       | Scroll offset and visible range for virtual lists                         |
| `useImagePreload`         | Priority queue for preloading images                                      |
| `useDebounce`             | Debounced value (used for search)                                         |
| `useRoutePreload`         | Preload adjacent route bundle on hover                                    |
| `usePageTracking`         | Fire Google Analytics pageview on route change                            |
| `useAuth`                 | Auth context access hook                                                  |
| `useAbility`              | CASL ability access                                                       |
| `use-mobile`              | Mobile breakpoint detection                                               |
| `useProductFilters`       | Filter state management (category, price, size)                           |
| `useProductView`          | Recently viewed tracking                                                  |
| `useProductImages`        | Product image management (upload, delete, reorder)                        |
| `useEmployeeDashboard`    | Employee dashboard metrics and KPIs                                       |
| `useEmployeeOrders`       | Orders visible to specific employee roles                                 |
| `useOrderNotifications`   | Realtime order status push notifications                                  |
| `usePagination`           | Page number and offset management                                         |
| `useRealtimeInventory`    | Real-time inventory level subscriptions                                   |
| `useRealtimeSubscription` | Generic real-time Supabase subscription hook                              |
| `useAdminProducts`        | Admin product CRUD operations                                             |
| `useReturns`              | Return request management                                                 |
| `use-product-realtime`    | Real-time product data updates                                            |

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

| What               | Where                                   |
| ------------------ | --------------------------------------- |
| Supabase client    | `src/integrations/supabase/client.ts`   |
| Database types     | `src/integrations/supabase/types.ts`    |
| Auth context       | `src/contexts/AuthContext.tsx`          |
| Admin auth context | `src/contexts/AdminAuthContext.tsx`     |
| CASL abilities     | `src/lib/abilities.ts`                  |
| Currency util      | `src/lib/utils.ts` → `formatCurrency()` |
| Route config       | `src/App.tsx`                           |
| Theme variables    | `src/index.css`                         |
| Tailwind config    | `tailwind.config.ts`                    |
| PostCSS config     | `postcss.config.js`                     |
| Vite config        | `vite.config.ts`                        |
| Vercel config      | `vercel.json`                           |
| TypeScript config  | `tsconfig.json`                         |
| Supabase config    | `supabase/config.toml`                  |
| Edge functions     | `supabase/functions/`                   |
| DB migrations      | `supabase/migrations/`                  |
| PWA manifest       | `public/manifest.json`                  |
| Editor settings    | `.vscode/settings.json`                 |
| CI/CD workflows    | `.github/workflows/`                    |
| OG image API       | `api/og/product.ts`                     |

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
