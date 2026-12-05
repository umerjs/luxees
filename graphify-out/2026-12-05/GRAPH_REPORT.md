# Graph Report - luxees (2026-12-04)

## Corpus Check

- 582 files · ~325,132 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary

- 3349 nodes · 8607 edges · 199 communities (176 shown, 19 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness

- Built from commit: `5f37b21d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- react
- badge.tsx
- cn
- AdminBlog.tsx
- dependencies
- package.json
- RouteGuard.tsx
- AdminProducts.tsx
- useAuth
- @supabase/supabase-js
- lib/cart/types.ts
- ProductDetail.tsx
- order-confirmation.tsx
- useStoreSettings
- useAdminOrders.ts
- send-2fa-code/index.ts
- SearchBar.tsx
- getCorsHeaders
- Review Moderation Quick Reference Guide
- Development & Deployment Guide — LUXE
- serverData.ts
- checkout/index.ts
- Products.tsx
- Google OAuth Setup — LUXEES
- input.tsx
- storage.ts
- CSV Import/Export Guide for Luxee Admin
- Verification & Test Guide — Admin Order System Audit (Phases 1–6)
- prisma-integration.test.ts
- customers/mutations.ts
- types/index.ts
- reviews/mutations.ts
- templates.ts
- compilerOptions
- analytics.ts
- utils.ts
- useGeolocation.ts
- reviews/types.ts
- validation/schemas.ts
- order-delivered.tsx
- ProductRecommendations.tsx
- send-order-confirmation/index.ts
- order-shipped.tsx
- welcome.tsx
- devDependencies
- supabase/types.ts
- inventory/queries.ts
- manifest.json
- CheckoutPage.tsx
- send-phone-otp/index.ts
- AuthContext.tsx
- admin-products/index.ts
- products/queries.ts
- ProductFilters.tsx
- form.tsx
- useAdminProducts.ts
- LUXEES Features – Detailed Documentation
- Auth.tsx
- useCart.ts
- ambient.d.ts
- Master Feature Inventory - LUXEES E-Commerce Platform
- Supabase Storage Setup — Luxees Admin Dashboard
- components.json
- Hardcoded Content Audit — luxees
- scripts
- prisma.ts
- Admin Features
- docs/README.md
- alert.tsx
- carousel.tsx
- providers.tsx
- ui/loading.tsx
- product/types.ts
- useAuthFlow.ts
- queryClient.ts
- AdminCommandPalette.tsx
- next
- metadata.ts
- useAdminDashboardStats.ts
- lib/phone.ts
- apiClient.ts
- Frontend
- store/index.ts
- chart.tsx
- AdminFAQ.tsx
- limiter.ts
- Technical Features
- User Roles
- Core Tables
- sidebar.tsx
- useFavorites.ts
- ShippingAddress.tsx
- imports
- compilerOptions
- Luxee Store — Architecture & System Design
- 5. EXTERNAL INTEGRATIONS
- returns/server.ts
- sheet.tsx
- Database Schema Overview
- Luxee Store — Admin Order System: Audit Findings & Fix Plan
- Customer-Facing Features
- OrderChat.tsx
- navigation-menu.tsx
- class-variance-authority
- csrf.ts
- orders/mutations.ts
- securityHeaders.ts
- form.ts
- Index.tsx
- newsletter-subscribe/index.ts
- Logger
- _shared/sentry.ts
- stripe-webhook/index.ts
- product.ts
- Authentication & 2FA
- cache/redis.ts
- Luxee Store — Replit Project
- EmployeeLayout.tsx
- order/types.ts
- user/types.ts
- Edge Functions Reference
- Performance Strategy
- 8. CONFIGURATION & ENVIRONMENT
- Multi-Step Checkout
- Customer Features
- Admin Features
- orders/validation.ts
- entities/cart/types.ts
- invokeEdgeFunction.ts
- createClient
- Security Architecture
- 1. PROJECT TYPE & PURPOSE
- Product Discovery & Recommendations
- Integration Features
- Supported Methods
- redis.ts
- zod
- useVirtualization.ts
- Core Architecture Layers
- Quick Reference
- Technology Stack
- LUXES Codebase Detailed Inventory
- 10. DOCUMENTATION
- 2. ALL API ROUTES & ENDPOINTS
- 3. DATABASE MODELS & SCHEMA
- Architecture Principles
- ProductBadge.tsx
- usePhoneOtp.ts
- domUtils.ts
- ProductStructuredData.tsx
- vercel.json
- Authentication & Authorization
- Pages Reference
- Design System
- State Management
- 4. AUTHENTICATION & AUTHORIZATION
- 6. CORE BUSINESS LOGIC
- SUMMARY
- Order Management & Real-time Tracking
- Content & Communication
- Troubleshooting
- Security Implementation
- Employee Features
- cart/mutations.ts
- privacy/page.tsx
- Deployment Guide
- Environment Variables
- Monitoring & Analytics
- Payment Processing
- Verification.md
- next.config.mjs
- useAdminOrderActions.ts
- usePagination.ts
- useAdminOrderActions
- BlogPostSchema.tsx
- useImagePreload.ts
- env.ts
- next-env.d.ts
- README.md
- AdminOrders
- structuredData.ts
- not-found.tsx
- validation/areas.ts
- z
- Prisma migrations & production setup
- app/sale/page.tsx
- terms/page.tsx
- SaleCountdown.tsx
- AdminAuth
- track-order/page.tsx
- AGENTS.md
- hover-card.tsx
- job-applications/page.tsx
- WarehouseDashboard
- redactSensitiveData

## God Nodes (most connected - your core abstractions)

1. `cn()` - 256 edges
2. `react` - 189 edges
3. `lucide-react` - 139 edges
4. `supabase` - 105 edges
5. `Button` - 98 edges
6. `sonner` - 85 edges
7. `formatCurrency()` - 79 edges
8. `useAuth()` - 59 edges
9. `Logger` - 59 edges
10. `Card` - 56 edges

## Surprising Connections (you probably didn't know these)

- `RoutePage()` --calls--> `buildBreadcrumbJsonLd()` [EXTRACTED]
  src/app/sale/page.tsx → lib/seo/metadata.ts
- `GET()` --calls--> `withCache()` [EXTRACTED]
  src/app/api/products/route.ts → lib/cache/redis.ts
- `GET()` --calls--> `withCache()` [EXTRACTED]
  src/app/api/products/[slug]/route.ts → lib/cache/redis.ts
- `GET()` --calls--> `withCache()` [EXTRACTED]
  src/app/api/storefront/route.ts → lib/cache/redis.ts
- `POST()` --calls--> `invalidateCacheKey()` [EXTRACTED]
  src/app/api/cache/invalidate/route.ts → lib/cache/redis.ts

## Import Cycles

- None detected.

## Communities (199 total, 19 thin omitted)

### Community 0 - "react"

Cohesion: 0.05
Nodes (73): framer-motion, lucide-react, react, sonner, Footer(), staticFooterLinks, staticTrustFeatures, Navigation() (+65 more)

### Community 1 - "badge.tsx"

Cohesion: 0.11
Nodes (42): date-fns, OrderTrackingBadge(), OrderTrackingBadgeProps, Advertisement, Category, JobApplication, ContactMessage, BlogPost (+34 more)

### Community 2 - "cn"

Cohesion: 0.05
Nodes (59): @radix-ui/react-context-menu, @radix-ui/react-dropdown-menu, @radix-ui/react-progress, @radix-ui/react-radio-group, @radix-ui/react-scroll-area, react-resizable-panels, vaul, SidebarBody (+51 more)

### Community 3 - "AdminBlog.tsx"

Cohesion: 0.12
Nodes (33): react-day-picker, @tanstack/react-query, AdminLayout(), AdminLayoutProps, NavGroup, NavItem, SidebarContentProps, CartSnapshotItem (+25 more)

### Community 4 - "dependencies"

Cohesion: 0.03
Nodes (74): dependencies, @casl/ability, @casl/react, class-variance-authority, clsx, cmdk, date-fns, dompurify (+66 more)

### Community 5 - "package.json"

Cohesion: 0.03
Nodes (59): name, overrides, serialize-javascript, private, type, version, baseline-browser-mapping, clsx (+51 more)

### Community 6 - "RouteGuard.tsx"

Cohesion: 0.04
Nodes (23): UserRole, gateLoadingMessages, RouteGuard(), RouteGuardProps, useRealtimeInventory(), AdminAbandonedCarts(), AdminAccountSettings(), AdminAdvertisements() (+15 more)

### Community 7 - "AdminProducts.tsx"

Cohesion: 0.12
Nodes (32): DiscountCodeDialog(), DiscountCode, Stats, Employee, EmployeeNote, NOTE_TYPES, ROLE_CONFIG, Category (+24 more)

### Community 8 - "useAuth"

Cohesion: 0.13
Nodes (22): MobileBottomNav, NavItem, AbilityProvider(), AbilityProviderProps, useAuth(), CartContext, CartContextType, CartItem (+14 more)

### Community 9 - "@supabase/supabase-js"

Cohesion: 0.07
Nodes (30): @supabase/supabase-js, supabase, log, log, RateLimitRequest, RateLimitResponse, log, RateLimitRequestSchema (+22 more)

### Community 10 - "lib/cart/types.ts"

Cohesion: 0.11
Nodes (20): getCartSummaryPrisma(), getCurrentUserCart(), AddCartItemInput, CART_ITEM_SELECT, CART_QUANTITY_MAX, CartAvailability, CartErrorCode, CartInsert (+12 more)

### Community 11 - "ProductDetail.tsx"

Cohesion: 0.11
Nodes (24): getEffectivePrice(), getEffectiveUnitPrice(), isSaleActive(), SaleCandidate, VariantCandidate, StockIndicator(), StockIndicatorProps, ReviewForm() (+16 more)

### Community 12 - "order-confirmation.tsx"

Cohesion: 0.05
Nodes (40): addressBox, addressText, codNotice, codText, container, content, deliveryBox, deliveryText (+32 more)

### Community 13 - "useStoreSettings"

Cohesion: 0.11
Nodes (20): defaultSettings, StoreSettingRow, StoreSettings, StoreSettingsContext, StoreSettingsContextType, StoreSettingsProvider(), useStoreSettings(), PaymentSettings() (+12 more)

### Community 14 - "useAdminOrders.ts"

Cohesion: 0.23
Nodes (11): AdminOrdersFilters, AdminOrdersResult, buildOrdersQuery(), buildSearchFilter(), fetchAdminOrdersPage(), fetchAllAdminOrders(), ORDERS_PER_PAGE, useAdminOrders() (+3 more)

### Community 15 - "send-2fa-code/index.ts"

Cohesion: 0.08
Nodes (17): AuthGateValue, logger, SupabaseEnv, logger, SendCodeSchema, SupabaseEnv, logger, SendVerificationSchema (+9 more)

### Community 16 - "SearchBar.tsx"

Cohesion: 0.18
Nodes (10): DesktopSearchBar(), MobileSearchOverlay(), popularCategories, sanitizeSearchQuery(), SearchBar(), SearchBarProps, SearchSuggestion, trendingSearches (+2 more)

### Community 17 - "getCorsHeaders"

Cohesion: 0.12
Nodes (27): handler(), handler(), log, RecommendationRequest, getCorsHeaders(), addRateLimitHeaders(), checkCombinedRateLimit(), checkRateLimit() (+19 more)

### Community 18 - "Review Moderation Quick Reference Guide"

Cohesion: 0.05
Nodes (37): Approval Email, Approve a Review, Approve Multiple Reviews, Audit Trail, Best Practices, Bulk action failed, Bulk Moderation, Can't approve/reject (+29 more)

### Community 19 - "Development & Deployment Guide — LUXE"

Cohesion: 0.06
Nodes (35): Available Scripts, Database, Deploying, Deploying Edge Functions, Deployment (Vercel), Dev Server Not Showing in Preview, Development & Deployment Guide — LUXE, Environment Variables (+27 more)

### Community 20 - "serverData.ts"

Cohesion: 0.10
Nodes (36): BlogPostDTO, getBlogPostBySlugPrisma(), getBlogPostBySlugServer(), listPublishedBlogPostsPrisma(), listPublishedBlogPostsServer(), getReviewSummaryServer(), buildBreadcrumbJsonLd(), buildPageMetadata() (+28 more)

### Community 21 - "checkout/index.ts"

Cohesion: 0.11
Nodes (22): CheckoutItemSchema, CheckoutRequest, CheckoutRequestSchema, findAuthUserIdByEmail(), getEffectivePrice(), GuestShippingSchema, handler(), INTERNAL_FUNCTION_SECRET (+14 more)

### Community 22 - "Products.tsx"

Cohesion: 0.11
Nodes (20): CartSkeleton(), ProductDetailSkeleton(), ProductGridSkeleton(), ActiveFilterTags(), ActiveFilterTagsProps, ProductFilters, getColumns(), Product (+12 more)

### Community 23 - "Google OAuth Setup — LUXEES"

Cohesion: 0.06
Nodes (31): 1) Google Cloud, 2) Supabase Provider, 3) Supabase URL Configuration, 4) Frontend Environment, 5) Smoke Test, 6) If It Fails, Auth Quickstart (Google + Supabase), Security (+23 more)

### Community 24 - "input.tsx"

Cohesion: 0.10
Nodes (36): FooterColumn, FooterLink, FooterProps, SocialLink, TrustFeature, DeliveryAssignmentDialogProps, DeliveryUser, DiscountCodeData (+28 more)

### Community 25 - "storage.ts"

Cohesion: 0.05
Nodes (48): ImageUploadManager(), ImageUploadManagerProps, isFiniteNumber(), UploadedImage, AppliedDiscount, CartItem, OrderSummary(), OrderSummaryProps (+40 more)

### Community 26 - "CSV Import/Export Guide for Luxee Admin"

Cohesion: 0.06
Nodes (30): Batch Processing, Best Practices, Bulk Operations, Category, CSV Format Rules, CSV Import/Export Guide for Luxee Admin, Export Format, Export Products (+22 more)

### Community 27 - "Verification & Test Guide — Admin Order System Audit (Phases 1–6)"

Cohesion: 0.06
Nodes (30): 0. How to use this guide, Final summary, Known identities, Phase 1 — Security (RPCs are staff-only), Phase 2 — Silent stock-update failure is now surfaced, Phase 3 — Idempotency guards, Phase 4 — Real payment fields (no more fabricated labels), Phase 5 — Tracking number consistency (bulk vs single) (+22 more)

### Community 28 - "prisma-integration.test.ts"

Cohesion: 0.12
Nodes (21): getAuthenticatedUserId(), getCurrentUserOrderById(), getCurrentUserOrders(), getCustomerOrderByIdPrisma(), getCustomerOrdersPrisma(), mapPrismaOrderWithItems(), PrismaOrderWithItems, AdminOrderView (+13 more)

### Community 29 - "customers/mutations.ts"

Cohesion: 0.15
Nodes (25): addressUpdateSchema, authenticatedUserId(), createCustomerAddress(), deleteCustomerAddress(), mapAddress(), mapProfile(), profileUpdateSchema, updateCurrentProfile() (+17 more)

### Community 30 - "types/index.ts"

Cohesion: 0.11
Nodes (26): BlogCategory, BlogPost, AdminUser, BulkEmailRequest, Category, DiscountCode, EmailTemplate, InventoryAdjustment (+18 more)

### Community 31 - "reviews/mutations.ts"

Cohesion: 0.28
Nodes (14): createReview(), createReviewServer(), deleteOwnReview(), mapReview(), moderateReview(), moderateReviewServer(), requireAdmin(), requireUser() (+6 more)

### Community 32 - "templates.ts"

Cohesion: 0.09
Nodes (21): ContactEmailSchema, log, RESEND_API_KEY, LockoutRequestSchema, log, resend, RESEND_API_KEY, logger (+13 more)

### Community 33 - "compilerOptions"

Cohesion: 0.07
Nodes (27): compilerOptions, allowJs, allowSyntheticDefaultImports, esModuleInterop, incremental, isolatedModules, jsx, lib (+19 more)

### Community 34 - "analytics.ts"

Cohesion: 0.17
Nodes (19): OrderSuccess(), Search(), AnalyticsProduct, gtag(), ProductLike, trackAddToCart(), trackAddToWishlist(), trackNewsletterSignup() (+11 more)

### Community 35 - "utils.ts"

Cohesion: 0.07
Nodes (25): AdminOrderUpdate, useAdminOrderTracking(), DashboardData, LowStockProduct, RecentOrder, useEmployeeDashboard(), QuickViewProps, StickyAddToCartProps (+17 more)

### Community 36 - "useGeolocation.ts"

Cohesion: 0.20
Nodes (12): GeolocationState, NominatimResponse, reverseGeocode(), useGeolocation(), AreaMatch, findZoneForArea(), fuzzyMatchArea(), isWithinKarachiBounds() (+4 more)

### Community 37 - "reviews/types.ts"

Cohesion: 0.10
Nodes (26): getProductReviewsServer(), mapPrismaReview(), CreateReviewInput, EMPTY_REVIEW_SUMMARY, ModerationInput, Review, ReviewFilters, ReviewInsert (+18 more)

### Community 38 - "validation/schemas.ts"

Cohesion: 0.08
Nodes (24): AddressInput, AdminSignInInput, adminSignInSchema, CartItemInput, ContactFormInput, contactFormSchema, DiscountCodeInput, discountCodeSchema (+16 more)

### Community 39 - "order-delivered.tsx"

Cohesion: 0.08
Nodes (23): brandName, button, buttonContainer, container, content, deliveryBox, deliveryText, deliveryTitle (+15 more)

### Community 40 - "ProductRecommendations.tsx"

Cohesion: 0.14
Nodes (18): DEFAULT_TITLES, ProductRecommendations(), ProductRecommendationsProps, RecommendationType, TYPE_ICONS, getProductClickCounts(), getRecentlyViewedCategories(), getRecentlyViewedProducts() (+10 more)

### Community 41 - "send-order-confirmation/index.ts"

Cohesion: 0.11
Nodes (20): handler(), INTERNAL_SECRET, log, resend, Check2FARequest, logger, EmailRequestSchema, getCorsHeadersForRequest() (+12 more)

### Community 42 - "order-shipped.tsx"

Cohesion: 0.08
Nodes (22): brandName, button, container, content, deliveryBox, deliveryText, deliveryTitle, emoji (+14 more)

### Community 43 - "welcome.tsx"

Cohesion: 0.08
Nodes (22): button, buttonContainer, container, content, deliveryInfoBox, deliveryText, emoji, footer (+14 more)

### Community 44 - "devDependencies"

Cohesion: 0.09
Nodes (22): devDependencies, baseline-browser-mapping, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, postcss (+14 more)

### Community 45 - "supabase/types.ts"

Cohesion: 0.14
Nodes (12): Product, ProductFiltersState, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums (+4 more)

### Community 46 - "inventory/queries.ts"

Cohesion: 0.18
Nodes (15): calculateAvailability(), checkProductAvailability(), checkVariantAvailability(), getProductAvailability(), getProductInventory(), getProductInventoryStatus(), getVariantAvailability(), getVariantInventory() (+7 more)

### Community 47 - "manifest.json"

Cohesion: 0.09
Nodes (21): background_color, categories, description, dir, display, handle_links, icons, id (+13 more)

### Community 48 - "CheckoutPage.tsx"

Cohesion: 0.16
Nodes (14): CheckoutProgress(), CheckoutProgressProps, CheckoutStep, DeliveryMethod(), DeliveryMethodProps, ShippingMethod, ShippingMethod, useCheckout() (+6 more)

### Community 49 - "send-phone-otp/index.ts"

Cohesion: 0.16
Nodes (11): AppError, createErrorResponse(), createRateLimitError(), createValidationError(), logger, SAFE_ERROR_MESSAGES, SafeErrorCode, withErrorHandling() (+3 more)

### Community 50 - "AuthContext.tsx"

Cohesion: 0.20
Nodes (12): AuthContext, AuthContextType, AuthProvider(), AuthState, VALID_ROLES, useAuth(), AuthGateStatus, GATE_REDIRECT (+4 more)

### Community 51 - "admin-products/index.ts"

Cohesion: 0.21
Nodes (19): destroyCloudinaryAssets(), extractCloudinaryPublicIdsFromImages(), fail(), ForbiddenError, handleCreateProduct(), handleDeleteProduct(), handler(), handleUpdateProduct() (+11 more)

### Community 52 - "products/queries.ts"

Cohesion: 0.11
Nodes (25): getFeaturedProducts(), getNewArrivalProducts(), getProductByIdPrisma(), getProductByIdServer(), getProductBySlugOrIdServer(), getProductBySlugPrisma(), getProductBySlugServer(), listProductsPrisma() (+17 more)

### Community 53 - "ProductFilters.tsx"

Cohesion: 0.18
Nodes (13): @radix-ui/react-accordion, @radix-ui/react-slider, use-debounce, ProductFiltersProps, AvailabilityOption, PRODUCT_SIZES, SortOption, FAQ() (+5 more)

### Community 54 - "form.tsx"

Cohesion: 0.23
Nodes (11): @radix-ui/react-label, @radix-ui/react-slot, FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItemContext, FormItemContextValue (+3 more)

### Community 55 - "useAdminProducts.ts"

Cohesion: 0.14
Nodes (16): ProductDialog(), slugify(), toDatetimeLocal(), IMAGES_KEY(), PRODUCTS_KEY, useAdminProducts(), useCreateProduct(), useDeleteProduct() (+8 more)

### Community 56 - "LUXEES Features – Detailed Documentation"

Cohesion: 0.11
Nodes (18): Admin Dashboard & Analytics, Advanced Discount System, Campaign Creation, Campaign Sending (Edge Function), CSV Import System, Dashboard Components, Discount Code Creation, Discount Validation During Checkout (+10 more)

### Community 57 - "Auth.tsx"

Cohesion: 0.24
Nodes (11): input-otp, Login2FAViewProps, maskPhone(), PhoneOtpModal(), PhoneOtpModalProps, otpSchema, signUpSchema, InputOTP (+3 more)

### Community 58 - "useCart.ts"

Cohesion: 0.33
Nodes (8): CartItem, clearGuestCart(), getGuestCart(), GuestCartItem, saveGuestCart(), useCart(), cartItemSchema, validateInput()

### Community 59 - "ambient.d.ts"

Cohesion: 0.11
Nodes (9): Resend, std/http/server.ts, Stripe, StripeCharge, StripeCheckoutSession, StripeDispute, StripeEvent, StripePaymentIntent (+1 more)

### Community 60 - "Master Feature Inventory - LUXEES E-Commerce Platform"

Cohesion: 0.12
Nodes (15): Authentication & Authorization, Authentication Methods, Authorization & Permissions, Backend Services, Data Models, Database Functions (PL/pgSQL), Database & ORM, Deployment & Hosting (+7 more)

### Community 61 - "Supabase Storage Setup — Luxees Admin Dashboard"

Cohesion: 0.12
Nodes (16): Debugging Commands, Key Files Reference, Migration 5a — Create `products` table, Migration 5b — Create `product_images` table, Migration 5c — Create storage bucket, Step 10 — Troubleshooting, Step 1 — Install Supabase CLI, Step 2 — Login to Supabase (+8 more)

### Community 62 - "components.json"

Cohesion: 0.12
Nodes (15): aliases, components, hooks, lib, ui, utils, rsc, $schema (+7 more)

### Community 63 - "Hardcoded Content Audit — luxees"

Cohesion: 0.12
Nodes (15): 10. Confirmed bugs / inconsistencies (action items, not just content), 1. Store-wide brand/config source of truth, 2. Homepage & marketing layer, 3. About / legal / support pages, 4. Product pages & catalog, 5. Cart & checkout, 6. Admin panel, 7. Auth / account / misc pages (+7 more)

### Community 64 - "scripts"

Cohesion: 0.09
Nodes (23): scripts, build, dev, env:pull, env:pull:preview, env:pull:production, env:sync, lint (+15 more)

### Community 65 - "prisma.ts"

Cohesion: 0.13
Nodes (28): checkPrismaHealth(), createPoolClient(), getConnectionString(), getMetricsStore(), getPrisma(), getPrismaMetrics(), getReadPrisma(), getShardPrisma() (+20 more)

### Community 66 - "Admin Features"

Cohesion: 0.13
Nodes (15): Admin Account Settings, Admin Features, Advertisement Management, Analytics & Insights, Communication, Content Management, Customer Management, Dashboard & Analytics (+7 more)

### Community 67 - "docs/README.md"

Cohesion: 0.13
Nodes (14): API & Edge Functions, Conclusion, Development Workflow, Email System, Future Roadmap, Introduction, Inventory Management, 📚 LUXEES Documentation (+6 more)

### Community 68 - "alert.tsx"

Cohesion: 0.18
Nodes (14): @casl/ability, @casl/react, PaymentMethod(), PaymentMethodProps, PermissionGuard(), PermissionGuardProps, useAbility(), Actions (+6 more)

### Community 69 - "carousel.tsx"

Cohesion: 0.17
Nodes (14): embla-carousel-react, Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext (+6 more)

### Community 70 - "providers.tsx"

Cohesion: 0.11
Nodes (18): ScrollToTop(), NotificationPreferences(), NotificationPermissionBanner(), NotificationProvider(), RouteObservers(), Theme, ThemeContext, ThemeContextType (+10 more)

### Community 71 - "ui/loading.tsx"

Cohesion: 0.16
Nodes (14): ButtonLoader, CardSkeleton, ContentBlockSkeleton, ImageSkeleton, InlineLoader, PageLoader, ProductCardSkeleton, ProductGridSkeleton (+6 more)

### Community 72 - "product/types.ts"

Cohesion: 0.20
Nodes (11): Product, ProductFull, ProductImage, ProductView, ProductWithImages, ProductWithVariants, Review, ProductImageRow (+3 more)

### Community 73 - "useAuthFlow.ts"

Cohesion: 0.29
Nodes (12): AuthFlowStep, clearTransientOAuthParams(), readOAuthErrorFromHash(), useAuthFlow(), AUTH_PATHS, getDeviceScopedIdentifier(), isOAuthCallbackUrl(), PENDING_OAUTH_REDIRECT_KEY (+4 more)

### Community 74 - "queryClient.ts"

Cohesion: 0.19
Nodes (7): AppError, getErrorMessage(), NetworkError, NotFoundError, UnauthorizedError, ValidationError, queryClient

### Community 75 - "AdminCommandPalette.tsx"

Cohesion: 0.22
Nodes (12): cmdk, AdminCommandPalette(), Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput (+4 more)

### Community 76 - "next"

Cohesion: 0.05
Nodes (21): buildNoIndexMetadata(), next, metadata, metadata, metadata, metadata, metadata, metadata (+13 more)

### Community 77 - "metadata.ts"

Cohesion: 0.09
Nodes (21): buildOrganizationJsonLd(), DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, getSiteUrl(), INDEX_ROBOTS, NOINDEX_ROBOTS, SITE_NAME, SITE_TAGLINE (+13 more)

### Community 78 - "useAdminDashboardStats.ts"

Cohesion: 0.22
Nodes (6): DashboardData, DashboardStats, LowStockProduct, RecentOrder, useAdminDashboardStats(), AdminDashboard()

### Community 79 - "lib/phone.ts"

Cohesion: 0.21
Nodes (11): CARRIER_STYLES, CarrierBadge(), CarrierBadgeProps, useCarrierDetect(), UseCarrierDetectReturn, getOperatorFromNumber(), normalizePhoneNumber(), Operator (+3 more)

### Community 80 - "apiClient.ts"

Cohesion: 0.22
Nodes (10): ApiError, ApiResponse, calculateBackoffDelay(), DEFAULT_RETRY_CONFIG, executeSupabaseQuery(), isRetryableError(), parseError(), RetryConfig (+2 more)

### Community 81 - "Frontend"

Cohesion: 0.17
Nodes (12): Backend, Edge Functions, Frontend, Next.js, PostgreSQL, Radix UI, React 19, shadcn/ui (+4 more)

### Community 82 - "store/index.ts"

Cohesion: 0.19
Nodes (9): react-redux, @reduxjs/toolkit, useAppSelector, AppDispatch, RootState, store, filtersSlice, FiltersState (+1 more)

### Community 83 - "chart.tsx"

Cohesion: 0.23
Nodes (10): recharts, ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartTooltipContent, getPayloadConfigFromPayload() (+2 more)

### Community 84 - "AdminFAQ.tsx"

Cohesion: 0.13
Nodes (30): NotificationPrefs, PreferenceItemProps, ShippingMethod, ShippingSettings(), EmailTwoFactorSetup(), ProductWithCategory, ReviewWithProduct, EmailCampaign (+22 more)

### Community 85 - "limiter.ts"

Cohesion: 0.15
Nodes (26): buildRateLimitHeaders(), checkApiRateLimit(), checkMemoryRateLimit(), checkRateLimit(), getClientIp(), getMemoryBuckets(), globalForLimiter, isRedisCircuitOpen() (+18 more)

### Community 86 - "Technical Features"

Cohesion: 0.18
Nodes (11): Accessibility, Form Handling & Validation, Frontend Architecture, Performance Optimization, PWA Features, Real-time Features, Security Features, SEO Features (+3 more)

### Community 87 - "User Roles"

Cohesion: 0.18
Nodes (11): Administrator, Authorization System, CASL Authorization, Customer, Customer Support, Delivery Employee, Operations Manager, Product Manager (+3 more)

### Community 88 - "Core Tables"

Cohesion: 0.18
Nodes (11): audit_logs, categories, Core Tables, Database Architecture, employees, order_items, orders, permissions (+3 more)

### Community 89 - "sidebar.tsx"

Cohesion: 0.08
Nodes (29): @radix-ui/react-tooltip, useIsMobile(), Sidebar, SidebarContent, SidebarContext, SidebarFooter, SidebarGroup, SidebarGroupAction (+21 more)

### Community 90 - "useFavorites.ts"

Cohesion: 0.24
Nodes (9): Favorite, NotificationOrderRow, showBrowserNotification(), showToastNotification(), STATUS_MESSAGES, useOrderNotifications(), PostgresChangesFilter, useRealtimeSubscription() (+1 more)

### Community 91 - "ShippingAddress.tsx"

Cohesion: 0.20
Nodes (13): react-hook-form, ContactInformation(), ContactInformationProps, SavedAddressSelector(), SavedAddressSelectorProps, ShippingAddress(), ShippingAddressProps, CustomerAddress (+5 more)

### Community 92 - "imports"

Cohesion: 0.18
Nodes (10): compilerOptions, lib, strict, imports, resend, std/, stripe, @supabase/supabase-js (+2 more)

### Community 93 - "compilerOptions"

Cohesion: 0.18
Nodes (10): compilerOptions, allowImportingTsExtensions, ignoreDeprecations, lib, module, moduleResolution, noEmit, strict (+2 more)

### Community 94 - "Luxee Store — Architecture & System Design"

Cohesion: 0.20
Nodes (9): Components Reference, Core Principles, Directory Structure, Engineering Philosophy, Hooks Reference, Key Shared Components, Luxee Store — Architecture & System Design, Routing & Code Splitting (+1 more)

### Community 95 - "5. EXTERNAL INTEGRATIONS"

Cohesion: 0.20
Nodes (10): 5. EXTERNAL INTEGRATIONS, Analytics, Authentication (OAuth), Caching & Rate Limiting, Database & Backend, Email Delivery, Error Tracking, Hosting (+2 more)

### Community 96 - "returns/server.ts"

Cohesion: 0.17
Nodes (15): findReturnOrder(), readError(), ReturnInputPayload, ReturnRequestResult, submitReturnRequest(), findOrderForCredentials(), ReturnOrder, ReturnOrderItem (+7 more)

### Community 97 - "sheet.tsx"

Cohesion: 0.22
Nodes (9): @radix-ui/react-dialog, SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader(), SheetOverlay, SheetTitle (+1 more)

### Community 98 - "Database Schema Overview"

Cohesion: 0.22
Nodes (9): Audit & Tracking, Auth & Security, Collections & Marketing, Content & Communication, Core E-commerce Tables, Database Schema Overview, Discounts & Sales, Shipping & Fulfillment (+1 more)

### Community 99 - "Luxee Store — Admin Order System: Audit Findings & Fix Plan"

Cohesion: 0.22
Nodes (8): How to run this with OpenCode, Luxee Store — Admin Order System: Audit Findings & Fix Plan, 🔴 Phase 1 — Security hole (fix first, before anything else), 🔴 Phase 2 — Silent failure: order status changes even when stock update fails, 🟠 Phase 3 — No idempotency guard on stock RPCs, 🟠 Phase 4 — "Payment status" is fabricated, not real, 🟡 Phase 5 — Validation inconsistency between single and bulk actions, 🟡 Phase 6 — Inventory audit trail is incomplete

### Community 100 - "Customer-Facing Features"

Cohesion: 0.22
Nodes (9): Checkout & Payment, Content Pages, Customer Account & Settings, Customer-Facing Features, Orders & Tracking, Product Discovery & Browsing, Product Reviews & Ratings, Promotional Features (+1 more)

### Community 101 - "OrderChat.tsx"

Cohesion: 0.20
Nodes (15): getOrderMessages(), markOrderMessageRead(), markOrderMessagesRead(), readError(), sendOrderMessage(), @radix-ui/react-avatar, baseNavItems, EmployeeNavigationProps (+7 more)

### Community 102 - "navigation-menu.tsx"

Cohesion: 0.25
Nodes (8): @radix-ui/react-navigation-menu, NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 103 - "class-variance-authority"

Cohesion: 0.29
Nodes (8): class-variance-authority, @radix-ui/react-toggle, @radix-ui/react-toggle-group, ToggleGroup, ToggleGroupContext, ToggleGroupItem, Toggle, toggleVariants

### Community 104 - "csrf.ts"

Cohesion: 0.47
Nodes (7): addCSRFToBody(), generateCSRFToken(), getCSRFHeaders(), getCSRFToken(), regenerateCSRFToken(), useCSRF(), validateCSRFToken()

### Community 105 - "orders/mutations.ts"

Cohesion: 0.13
Nodes (22): cancelOrder(), cancelOrderInTransaction(), InventoryTransactionError, OrderStockResult, ReservationResult, shipOrder(), shipOrderInTransaction(), TxClient (+14 more)

### Community 106 - "securityHeaders.ts"

Cohesion: 0.22
Nodes (3): CONTENT_SECURITY_POLICY, SECURITY_CONFIG, SECURITY_HEADERS

### Community 107 - "form.ts"

Cohesion: 0.22
Nodes (8): CheckoutFormData, ContactFormData, DiscountFormData, LoginFormData, ProductFormData, ProfileFormData, ReviewFormData, SignupFormData

### Community 108 - "Index.tsx"

Cohesion: 0.09
Nodes (18): AccessibilityNav(), BestDeals(), BestDealsProps, SectionHeader(), SectionHeaderProps, DBProduct, AdvertisementPopup(), badges (+10 more)

### Community 109 - "newsletter-subscribe/index.ts"

Cohesion: 0.22
Nodes (5): corsHeaders, log, RateLimitRecord, RateLimitResult, subscribeSchema

### Community 111 - "_shared/sentry.ts"

Cohesion: 0.36
Nodes (8): captureException(), captureMessage(), log, parseStackTrace(), sanitizeExtra(), sendToSentry(), SENTRY_DSN, SentryEvent

### Community 113 - "product.ts"

Cohesion: 0.39
Nodes (7): buildHtml(), escapeHtml(), fetchSupabase(), getImageOptimizedUrl(), handler(), VercelRequest, VercelResponse

### Community 114 - "Authentication & 2FA"

Cohesion: 0.25
Nodes (8): Authentication & 2FA, Method 1: Email/Password Authentication, Method 2: Google OAuth 2.0, Method 3: Two-Factor Authentication (2FA), Option A: Email OTP, Option B: TOTP (Authenticator App), Overview, Session Management

### Community 115 - "cache/redis.ts"

Cohesion: 0.20
Nodes (23): CacheOptions, CacheStats, clearL1Cache(), deleteL1Key(), getCacheStats(), getInFlightStore(), getL1(), getL1Store() (+15 more)

### Community 116 - "Luxee Store — Replit Project"

Cohesion: 0.25
Nodes (7): Architecture, Key Environment Variables, Luxee Store — Replit Project, Overview, Running the App, Supabase Edge Functions, User Preferences

### Community 117 - "EmployeeLayout.tsx"

Cohesion: 0.15
Nodes (7): ALLOWED_ROLES, EmployeeLayout(), ErrorBoundary, isChunkLoadError(), Props, SentryErrorBoundary, State

### Community 118 - "order/types.ts"

Cohesion: 0.29
Nodes (7): Order, OrderItem, OrderStatus, OrderWithItems, ReturnItem, ReturnRequest, ReturnStatus

### Community 119 - "user/types.ts"

Cohesion: 0.25
Nodes (7): CustomerAddress, Notification, NotificationPreferences, Profile, User2FACode, User2FASettings, UserRole

### Community 120 - "Edge Functions Reference"

Cohesion: 0.29
Nodes (7): Admin & Operations, Authentication & 2FA, Edge Functions Reference, Email & Notifications, Payments & Checkout, Products & Content, Scheduled / Internal

### Community 121 - "Performance Strategy"

Cohesion: 0.29
Nodes (7): Caching, Code Splitting, Debouncing, Image Loading, Memoization, Performance Strategy, Virtual Scrolling

### Community 122 - "8. CONFIGURATION & ENVIRONMENT"

Cohesion: 0.29
Nodes (7): 8. CONFIGURATION & ENVIRONMENT, Build & Development Configuration, Environment Variables (Edge Functions/Backend), Environment Variables (Frontend), Feature Flags & Store Configuration, PWA Configuration, Security Headers

### Community 123 - "Multi-Step Checkout"

Cohesion: 0.29
Nodes (7): Multi-Step Checkout, Order Creation (Backend Flow), Overview, Step 1: Contact Information, Step 2: Shipping Address, Step 3: Delivery Method, Step 4: Payment Method & Summary

### Community 124 - "Customer Features"

Cohesion: 0.29
Nodes (7): Account Management, Checkout, Customer Features, Order Tracking, Product Discovery, Shopping Cart, Wishlist

### Community 125 - "Admin Features"

Cohesion: 0.29
Nodes (7): Admin Features, Analytics, Dashboard, Employee Management, Marketing, Order Management, Product Management

### Community 126 - "orders/validation.ts"

Cohesion: 0.29
Nodes (5): BulkTransitionOrderStatusSchema, OrderStatusSchema, PaymentStatusSchema, TransitionOrderStatusSchema, VALID_STATUS_TRANSITIONS

### Community 127 - "entities/cart/types.ts"

Cohesion: 0.38
Nodes (6): AddToCartParams, CartItem, CartItemDisplay, CartItemWithProduct, UpdateCartParams, ProductVariant

### Community 128 - "invokeEdgeFunction.ts"

Cohesion: 0.33
Nodes (6): Login2FAView(), getFunctionAuthHeaders(), getFunctionAuthHeadersFromClient(), EdgeFunctionResult, invokeEdgeFunction(), InvokeOptions

### Community 129 - "createClient"

Cohesion: 0.17
Nodes (17): assertOrderAccess(), getOrderMessages(), mapMessage(), markOrderMessageRead(), markOrderMessagesRead(), OrderChatMessageRow, requireUser(), sendOrderMessage() (+9 more)

### Community 130 - "Security Architecture"

Cohesion: 0.33
Nodes (6): Application Layer, Content Security, Database Layer, Input Validation, Rate Limiting, Security Architecture

### Community 131 - "1. PROJECT TYPE & PURPOSE"

Cohesion: 0.33
Nodes (6): 1. PROJECT TYPE & PURPOSE, Build Configuration, Documentation Files, Key Features, Overview, Project Type

### Community 132 - "Product Discovery & Recommendations"

Cohesion: 0.33
Nodes (6): Components Involved, Feature 1: Intelligent Product Filtering, Feature 2: AI-Powered Product Recommendations, Hooks & Services, Overview, Product Discovery & Recommendations

### Community 133 - "Integration Features"

Cohesion: 0.33
Nodes (6): Analytics Integration, Caching Integration, Email Delivery Integration, Error Tracking Integration, Integration Features, Payment Integration

### Community 134 - "Supported Methods"

Cohesion: 0.33
Nodes (6): Authentication Flow, Authentication System, Email Authentication, Google OAuth, Supported Methods, Two Factor Authentication

### Community 135 - "redis.ts"

Cohesion: 0.47
Nodes (5): @upstash/redis, getRedis(), invalidateCache(), log, withCache()

### Community 136 - "zod"

Cohesion: 0.12
Nodes (14): zod, BulkEmailRequestSchema, log, resend, RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, supabaseClient (+6 more)

### Community 137 - "useVirtualization.ts"

Cohesion: 0.33
Nodes (3): GridVirtualizationOptions, VirtualizationOptions, VirtualizedItem

### Community 138 - "Core Architecture Layers"

Cohesion: 0.40
Nodes (5): 1. Presentation Layer, 2. State Management Layer, 3. Data Access Layer, 4. Edge Layer, Core Architecture Layers

### Community 139 - "Quick Reference"

Cohesion: 0.40
Nodes (5): Adding a New Admin Page, Adding a New Page, Common File Locations, Find Any File, Quick Reference

### Community 140 - "Technology Stack"

Cohesion: 0.40
Nodes (5): Backend & Services, Build Tooling, Configuration Boundaries, Frontend, Technology Stack

### Community 141 - "LUXES Codebase Detailed Inventory"

Cohesion: 0.40
Nodes (4): 7. UI COMPONENTS, 9. TESTING, Component Organization, LUXES Codebase Detailed Inventory

### Community 142 - "10. DOCUMENTATION"

Cohesion: 0.40
Nodes (5): 10. DOCUMENTATION, Code Documentation, Examples & Assets, Generated Documentation, Operational Documentation (in `/docs`)

### Community 143 - "2. ALL API ROUTES & ENDPOINTS"

Cohesion: 0.40
Nodes (5): 2. ALL API ROUTES & ENDPOINTS, Frontend Routes (Pages), OG (Open Graph) API, Supabase Direct API Calls, Supabase Edge Functions (Backend API)

### Community 144 - "3. DATABASE MODELS & SCHEMA"

Cohesion: 0.40
Nodes (5): 3. DATABASE MODELS & SCHEMA, Core Tables, Database Functions (PL/pgSQL), Database Type, Row-Level Security (RLS) Policies

### Community 145 - "Architecture Principles"

Cohesion: 0.40
Nodes (5): Architecture Principles, Performance, Scalability, Security, System Architecture

### Community 147 - "usePhoneOtp.ts"

Cohesion: 0.40
Nodes (4): usePhoneOtp(), UsePhoneOtpOptions, UsePhoneOtpReturn, pkPhoneSchema

### Community 148 - "domUtils.ts"

Cohesion: 0.70
Nodes (4): getFiniteClientCoordinate(), getFiniteDragCoordinate(), isFiniteNumber(), safeElementFromPoint()

### Community 149 - "ProductStructuredData.tsx"

Cohesion: 0.60
Nodes (3): generateProductSchema(), ProductStructuredData(), ProductStructuredDataProps

### Community 150 - "vercel.json"

Cohesion: 0.40
Nodes (4): buildCommand, framework, headers, outputDirectory

### Community 151 - "Authentication & Authorization"

Cohesion: 0.50
Nodes (4): 2FA, Auth Flow, Authentication & Authorization, Role Hierarchy

### Community 152 - "Pages Reference"

Cohesion: 0.50
Nodes (4): Admin Pages (all require admin role), Customer-Facing Pages, Employee Pages (wrapped in `<RouteGuard>` with EmployeeLayout), Pages Reference

### Community 153 - "Design System"

Cohesion: 0.50
Nodes (4): Design System, Rules, shadcn/ui, Theme: Cozy 2025

### Community 154 - "State Management"

Cohesion: 0.50
Nodes (4): Optimistic Updates, Realtime, Server State (TanStack Query), State Management

### Community 155 - "4. AUTHENTICATION & AUTHORIZATION"

Cohesion: 0.50
Nodes (4): 4. AUTHENTICATION & AUTHORIZATION, Authentication Methods, Authorization & Role-Based Access Control (RBAC), Session Management

### Community 156 - "6. CORE BUSINESS LOGIC"

Cohesion: 0.50
Nodes (4): 6. CORE BUSINESS LOGIC, Contexts (State Management), Hooks (Business Logic), Services & Utilities

### Community 157 - "SUMMARY"

Cohesion: 0.50
Nodes (4): Architecture Highlights, Key Statistics, Next Steps for Master Feature Inventory, SUMMARY

### Community 158 - "Order Management & Real-time Tracking"

Cohesion: 0.50
Nodes (4): Order Creation, Order Management & Real-time Tracking, Order Status Transitions (Admin), Real-time Order Tracking

### Community 159 - "Content & Communication"

Cohesion: 0.50
Nodes (4): Blog & Articles, Content & Communication, FAQ System, Job Postings

### Community 160 - "Troubleshooting"

Cohesion: 0.50
Nodes (4): Authentication Issues, Edge Functions Fail, Environment Variables Not Working, Troubleshooting

### Community 161 - "Security Implementation"

Cohesion: 0.50
Nodes (4): Backend Security, Data Security, Frontend Security, Security Implementation

### Community 162 - "Employee Features"

Cohesion: 0.50
Nodes (4): Customer Support Dashboard, Delivery Dashboard, Employee Features, Warehouse Dashboard

### Community 163 - "cart/mutations.ts"

Cohesion: 0.33
Nodes (14): addCartItem(), addCurrentUserCartItem(), clearCart(), clearCurrentUserCart(), removeCartItem(), removeCurrentUserCartItem(), requireUser(), updateCartItem() (+6 more)

### Community 164 - "privacy/page.tsx"

Cohesion: 0.10
Nodes (8): metadata, metadata, metadata, metadata, PrivacyPolicy(), Returns(), ShippingInfo(), SizeGuide()

### Community 165 - "Deployment Guide"

Cohesion: 0.67
Nodes (3): Backend, Deployment Guide, Frontend

### Community 166 - "Environment Variables"

Cohesion: 0.67
Nodes (3): Backend, Environment Variables, Frontend

### Community 167 - "Monitoring & Analytics"

Cohesion: 0.67
Nodes (3): Google Analytics, Monitoring & Analytics, Sentry

### Community 168 - "Payment Processing"

Cohesion: 0.67
Nodes (3): Payment Flow, Payment Processing, Stripe Integration

### Community 171 - "useAdminOrderActions.ts"

Cohesion: 0.19
Nodes (9): BulkTransitionResult, EMAILABLE_STATUSES, sendTransitionEmails(), TransitionResult, Order, OrderItem, DeliveryDashboard(), OrderEmailResult (+1 more)

### Community 173 - "useAdminOrderActions"

Cohesion: 0.21
Nodes (11): DeliveryAssignmentDialog(), OrderDetailsDialog(), useAdminOrderActions(), canTransitionOrder(), getAllowedOrderTransitions(), isOrderStatus(), ORDER_STATUSES, OrderStatus (+3 more)

### Community 175 - "useImagePreload.ts"

Cohesion: 0.33
Nodes (9): failedImages, pendingQueue, preloadedImages, preloadImage(), preloadImages(), processQueue(), queueImagePreload(), useIntersectionPreload() (+1 more)

### Community 176 - "env.ts"

Cohesion: 0.31
Nodes (7): assertServerEnv(), DATABASE_ENV, EnvIssue, isSet(), REQUIRED_SERVER_ENV, validateServerEnv(), register()

### Community 179 - "AdminOrders"

Cohesion: 0.33
Nodes (8): AdminOrder, buildOrdersCsv(), CSV_HEADERS, downloadOrdersCsv(), escapeCsv(), formatExportFilename(), pad2(), AdminOrders()

### Community 180 - "structuredData.ts"

Cohesion: 0.28
Nodes (5): BreadcrumbSchema, generateOrganizationSchema(), OrganizationSchema, ProductSchema, OrganizationSchema()

### Community 183 - "validation/areas.ts"

Cohesion: 0.22
Nodes (8): DeliveryZone, DeliveryZoneSchema, GeoCoordinatesSchema, KarachiAreas, KarachiAreasSchema, KarachiBoundsSchema, parsed, validatedAreas

### Community 185 - "Prisma migrations & production setup"

Cohesion: 0.25
Nodes (7): Baseline, Connection URLs, Database roles, Deployment, Environment validation, Everyday workflow, Prisma migrations & production setup

### Community 186 - "app/sale/page.tsx"

Cohesion: 0.40
Nodes (4): metadata, revalidate, RoutePage(), Sale()

### Community 188 - "SaleCountdown.tsx"

Cohesion: 0.50
Nodes (4): calcTimeLeft(), SaleCountdown(), SaleCountdownProps, TimeLeft

## Knowledge Gaps

- **1420 isolated node(s):** `VercelRequest`, `VercelResponse`, `$schema`, `style`, `rsc` (+1415 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1644 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `badge.tsx`, `cn`, `AdminBlog.tsx`, `package.json`, `RouteGuard.tsx`, `AdminProducts.tsx`, `useAuth`, `useVirtualization.ts`, `ProductDetail.tsx`, `useStoreSettings`, `SearchBar.tsx`, `ProductBadge.tsx`, `usePhoneOtp.ts`, `Products.tsx`, `input.tsx`, `storage.ts`, `utils.ts`, `useGeolocation.ts`, `ProductRecommendations.tsx`, `useAdminOrderActions.ts`, `usePagination.ts`, `useImagePreload.ts`, `CheckoutPage.tsx`, `AuthContext.tsx`, `structuredData.ts`, `ProductFilters.tsx`, `form.tsx`, `Auth.tsx`, `useCart.ts`, `SaleCountdown.tsx`, `hover-card.tsx`, `alert.tsx`, `carousel.tsx`, `providers.tsx`, `ui/loading.tsx`, `useAuthFlow.ts`, `AdminCommandPalette.tsx`, `next`, `metadata.ts`, `lib/phone.ts`, `chart.tsx`, `AdminFAQ.tsx`, `sidebar.tsx`, `useFavorites.ts`, `ShippingAddress.tsx`, `returns/server.ts`, `sheet.tsx`, `OrderChat.tsx`, `navigation-menu.tsx`, `class-variance-authority`, `Index.tsx`, `EmployeeLayout.tsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Why does `@supabase/supabase-js` connect `@supabase/supabase-js` to `react`, `invokeEdgeFunction.ts`, `package.json`, `useAuth`, `zod`, `send-2fa-code/index.ts`, `getCorsHeaders`, `checkout/index.ts`, `templates.ts`, `send-order-confirmation/index.ts`, `send-phone-otp/index.ts`, `AuthContext.tsx`, `admin-products/index.ts`, `useCart.ts`, `useAuthFlow.ts`, `AdminFAQ.tsx`, `useFavorites.ts`, `newsletter-subscribe/index.ts`, `stripe-webhook/index.ts`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Why does `zod` connect `zod` to `react`, `AdminBlog.tsx`, `package.json`, `@supabase/supabase-js`, `send-2fa-code/index.ts`, `getCorsHeaders`, `checkout/index.ts`, `input.tsx`, `customers/mutations.ts`, `templates.ts`, `reviews/types.ts`, `validation/schemas.ts`, `send-order-confirmation/index.ts`, `admin-products/index.ts`, `validation/areas.ts`, `AdminFAQ.tsx`, `ShippingAddress.tsx`, `newsletter-subscribe/index.ts`, `orders/validation.ts`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **What connects `VercelRequest`, `VercelResponse`, `$schema` to the rest of the system?**
  _1420 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.052567829457364344 - nodes in this community are weakly interconnected._
- **Should `badge.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10675990675990676 - nodes in this community are weakly interconnected._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.04603580562659847 - nodes in this community are weakly interconnected._
