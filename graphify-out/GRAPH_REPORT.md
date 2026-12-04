# Graph Report - luxees  (2026-12-04)

## Corpus Check
- 488 files · ~307,958 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 3103 nodes · 7922 edges · 185 communities (164 shown, 16 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5a6a7df2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react
- lucide-react
- cn
- utils.ts
- dependencies
- package.json
- App.tsx
- AdminBlog.tsx
- useAuth
- @supabase/supabase-js
- lib/cart/types.ts
- ProductDetail.tsx
- order-confirmation.tsx
- Index.tsx
- useAdminOrders.ts
- send-2fa-code/index.ts
- formatCurrency
- getCorsHeaders
- Review Moderation Quick Reference Guide
- Development & Deployment Guide — LUXE
- button.tsx
- zod
- Products.tsx
- Google OAuth Setup — LUXEES
- Footer.tsx
- ImageUploadManager.tsx
- CSV Import/Export Guide for Luxee Admin
- Verification & Test Guide — Admin Order System Audit (Phases 1–6)
- orders/queries.ts
- customers/mutations.ts
- types/index.ts
- reviews/mutations.ts
- templates.ts
- compilerOptions
- useCheckout.ts
- compilerOptions
- useGeolocation.ts
- reviews/queries.ts
- validation/schemas.ts
- order-delivered.tsx
- ProductRecommendations.tsx
- send-order-confirmation/index.ts
- order-shipped.tsx
- welcome.tsx
- devDependencies
- supabase/types.ts
- Database
- manifest.json
- Navigation.tsx
- send-phone-otp/index.ts
- AuthContext.tsx
- admin-products/index.ts
- products/queries.ts
- ProductFilters.tsx
- Contact.tsx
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
- compilerOptions
- Admin Features
- docs/README.md
- PermissionGuard.tsx
- carousel.tsx
- legacy-app.tsx
- ui/loading.tsx
- product/types.ts
- useAuthFlow.ts
- queryClient.ts
- AdminCommandPalette.tsx
- CheckoutPage.tsx
- main.tsx
- AdminDashboard.tsx
- lib/phone.ts
- apiClient.ts
- Frontend
- store/index.ts
- chart.tsx
- DeliveryDashboard.tsx
- SafeStorage
- Technical Features
- User Roles
- Core Tables
- context-menu.tsx
- NotificationProvider.tsx
- checkout.ts
- imports
- compilerOptions
- Luxee Store — Architecture & System Design
- 5. EXTERNAL INTEGRATIONS
- returns/data.ts
- sheet.tsx
- Database Schema Overview
- Luxee Store — Admin Order System: Audit Findings & Fix Plan
- Customer-Facing Features
- EmployeeNavigation.tsx
- navigation-menu.tsx
- toggle-group.tsx
- csrf.ts
- OptimizedImage.tsx
- securityHeaders.ts
- form.ts
- LazyLoad.tsx
- newsletter-subscribe/index.ts
- Logger
- _shared/sentry.ts
- stripe-webhook/index.ts
- product.ts
- Authentication & 2FA
- order-chat/data.ts
- Luxee Store — Replit Project
- ErrorBoundary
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
- PromoBannerSlider.tsx
- Security Architecture
- 1. PROJECT TYPE & PURPOSE
- Product Discovery & Recommendations
- Integration Features
- Supported Methods
- redis.ts
- usePageTracking.ts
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
- scroll-area.tsx
- resizable.tsx
- Deployment Guide
- Environment Variables
- Monitoring & Analytics
- Payment Processing
- Verification.md
- next.config.mjs
- ScrollToTop.tsx
- usePagination.ts
- supabase.ts
- BlogPostSchema.tsx
- sonner.tsx
- vite-env.d.ts
- next-env.d.ts
- README.md
- z

## God Nodes (most connected - your core abstractions)
1. `cn()` - 258 edges
2. `react` - 188 edges
3. `lucide-react` - 139 edges
4. `supabase` - 106 edges
5. `Button` - 97 edges
6. `sonner` - 85 edges
7. `formatCurrency()` - 77 edges
8. `@supabase/supabase-js` - 66 edges
9. `useAuth()` - 62 edges
10. `react-router-dom` - 61 edges

## Surprising Connections (you probably didn't know these)
- `OrderChat()` --calls--> `getOrderMessages()`  [EXTRACTED]
  src/features/orders/components/OrderChat.tsx → lib/order-chat/data.ts
- `OrderChat()` --calls--> `markOrderMessagesRead()`  [EXTRACTED]
  src/features/orders/components/OrderChat.tsx → lib/order-chat/data.ts
- `OrderChat()` --calls--> `markOrderMessageRead()`  [EXTRACTED]
  src/features/orders/components/OrderChat.tsx → lib/order-chat/data.ts
- `OrderChat()` --calls--> `sendOrderMessage()`  [EXTRACTED]
  src/features/orders/components/OrderChat.tsx → lib/order-chat/data.ts
- `useReturns()` --calls--> `findReturnOrder()`  [EXTRACTED]
  src/features/orders/hooks/useReturns.ts → lib/returns/data.ts

## Import Cycles
- None detected.

## Communities (185 total, 16 thin omitted)

### Community 0 - "react"
Cohesion: 0.07
Nodes (64): react, sonner, NotificationPreferences(), NotificationPrefs, PreferenceItemProps, DiscountCodeData, DiscountCodeDialog(), DiscountCodeDialogProps (+56 more)

### Community 1 - "lucide-react"
Cohesion: 0.08
Nodes (54): lucide-react, gateLoadingMessages, RouteGuard(), DeliveryAssignmentDialogProps, DeliveryUser, applicationSchema, JobApplicationDialogProps, ProductDialogProps (+46 more)

### Community 2 - "cn"
Cohesion: 0.04
Nodes (73): @radix-ui/react-menubar, @radix-ui/react-radio-group, @radix-ui/react-tooltip, vaul, SidebarBody, ProductGrid(), ProductGridProps, AccountSettings() (+65 more)

### Community 3 - "utils.ts"
Cohesion: 0.08
Nodes (53): date-fns, react-day-picker, @tanstack/react-query, AdminLayout(), AdminLayoutProps, NavGroup, NavItem, SidebarContentProps (+45 more)

### Community 4 - "dependencies"
Cohesion: 0.03
Nodes (74): dependencies, @casl/ability, @casl/react, class-variance-authority, clsx, cmdk, date-fns, dompurify (+66 more)

### Community 5 - "package.json"
Cohesion: 0.03
Nodes (63): name, overrides, serialize-javascript, private, type, version, baseline-browser-mapping, clsx (+55 more)

### Community 6 - "App.tsx"
Cohesion: 0.03
Nodes (62): AboutUs, AccountSettings, AddressOnboarding, AdminAbandonedCarts, AdminAccountSettings, AdminAdvertisements, AdminAnalytics, AdminAuth (+54 more)

### Community 7 - "AdminBlog.tsx"
Cohesion: 0.10
Nodes (41): blogPostFormSchema, BlogPostFormValues, BlogPostRow, RichTextEditorProps, StatusFilter, Category, DiscountCode, Stats (+33 more)

### Community 8 - "useAuth"
Cohesion: 0.07
Nodes (39): react-router-dom, MobileBottomNav, NavItem, useAuth(), CartContext, CartContextType, CartItem, CartProvider() (+31 more)

### Community 9 - "@supabase/supabase-js"
Cohesion: 0.08
Nodes (28): @supabase/supabase-js, log, log, RateLimitRequest, RateLimitResponse, log, RateLimitRequestSchema, log (+20 more)

### Community 10 - "lib/cart/types.ts"
Cohesion: 0.09
Nodes (38): addCartItem(), addCurrentUserCartItem(), CartMutationClient, clearCart(), clearCurrentUserCart(), removeCartItem(), removeCurrentUserCartItem(), requireUser() (+30 more)

### Community 11 - "ProductDetail.tsx"
Cohesion: 0.07
Nodes (30): getEffectivePrice(), getEffectiveUnitPrice(), isSaleActive(), SaleCandidate, VariantCandidate, CartSkeleton(), ProductDetailSkeleton(), StockIndicator() (+22 more)

### Community 12 - "order-confirmation.tsx"
Cohesion: 0.05
Nodes (40): addressBox, addressText, codNotice, codText, container, content, deliveryBox, deliveryText (+32 more)

### Community 13 - "Index.tsx"
Cohesion: 0.10
Nodes (28): AccessibilityNav(), Navigation(), defaultSettings, StoreSettingRow, StoreSettings, StoreSettingsContext, StoreSettingsContextType, useStoreSettings() (+20 more)

### Community 14 - "useAdminOrders.ts"
Cohesion: 0.08
Nodes (36): DeliveryAssignmentDialog(), OrderDetailsDialog(), sendTransitionEmails(), useAdminOrderActions(), AdminOrder, AdminOrdersFilters, AdminOrdersResult, buildOrdersQuery() (+28 more)

### Community 15 - "send-2fa-code/index.ts"
Cohesion: 0.06
Nodes (21): AuthGateValue, logger, SupabaseEnv, logger, SendCodeSchema, SupabaseEnv, logger, SendVerificationSchema (+13 more)

### Community 16 - "formatCurrency"
Cohesion: 0.07
Nodes (31): DeliveryMethod(), DeliveryMethodProps, ShippingMethod, ActiveFilterTags(), ActiveFilterTagsProps, ProductFilters, DesktopSearchBar(), MobileSearchOverlay() (+23 more)

### Community 17 - "getCorsHeaders"
Cohesion: 0.10
Nodes (30): handler(), handler(), log, RecommendationRequest, getCorsHeaders(), isAllowedOrigin(), addRateLimitHeaders(), checkCombinedRateLimit() (+22 more)

### Community 18 - "Review Moderation Quick Reference Guide"
Cohesion: 0.05
Nodes (37): Approval Email, Approve a Review, Approve Multiple Reviews, Audit Trail, Best Practices, Bulk action failed, Bulk Moderation, Can't approve/reject (+29 more)

### Community 19 - "Development & Deployment Guide — LUXE"
Cohesion: 0.06
Nodes (35): Available Scripts, Database, Deploying, Deploying Edge Functions, Deployment (Vercel), Dev Server Not Showing in Preview, Development & Deployment Guide — LUXE, Environment Variables (+27 more)

### Community 20 - "button.tsx"
Cohesion: 0.09
Nodes (25): class-variance-authority, RealtimeIndicator(), RealtimeIndicatorProps, OrderTrackingBadge(), OrderTrackingBadgeProps, PaymentMethodProps, OrderRow, OrderUpdate (+17 more)

### Community 21 - "zod"
Cohesion: 0.08
Nodes (30): zod, CheckoutItemSchema, CheckoutRequest, CheckoutRequestSchema, findAuthUserIdByEmail(), getEffectivePrice(), GuestShippingSchema, handler() (+22 more)

### Community 22 - "Products.tsx"
Cohesion: 0.11
Nodes (26): ProductGridSkeleton(), getColumns(), Product, SmartProductGrid, SmartProductGridProps, StandardProductGrid, VirtualizedProductGrid, VirtualizedProductGridProps (+18 more)

### Community 23 - "Google OAuth Setup — LUXEES"
Cohesion: 0.06
Nodes (31): 1) Google Cloud, 2) Supabase Provider, 3) Supabase URL Configuration, 4) Frontend Environment, 5) Smoke Test, 6) If It Fails, Auth Quickstart (Google + Supabase), Security (+23 more)

### Community 24 - "Footer.tsx"
Cohesion: 0.11
Nodes (16): Footer(), FooterColumn, FooterLink, FooterProps, SocialLink, staticFooterLinks, staticTrustFeatures, TrustFeature (+8 more)

### Community 25 - "ImageUploadManager.tsx"
Cohesion: 0.09
Nodes (28): ImageUploadManager(), ImageUploadManagerProps, isFiniteNumber(), UploadedImage, AdminAdvertisements(), AdminBlog(), generateSlug(), buildCloudinaryUrl() (+20 more)

### Community 26 - "CSV Import/Export Guide for Luxee Admin"
Cohesion: 0.06
Nodes (30): Batch Processing, Best Practices, Bulk Operations, Category, CSV Format Rules, CSV Import/Export Guide for Luxee Admin, Export Format, Export Products (+22 more)

### Community 27 - "Verification & Test Guide — Admin Order System Audit (Phases 1–6)"
Cohesion: 0.06
Nodes (30): 0. How to use this guide, Final summary, Known identities, Phase 1 — Security (RPCs are staff-only), Phase 2 — Silent stock-update failure is now surfaced, Phase 3 — Idempotency guards, Phase 4 — Real payment fields (no more fabricated labels), Phase 5 — Tracking number consistency (bulk vs single) (+22 more)

### Community 28 - "orders/queries.ts"
Cohesion: 0.12
Nodes (26): bulkTransitionOrderStatus(), bulkTransitionOrderStatusAsAdmin(), OrderMutationClient, transitionOrderStatus(), transitionOrderStatusAsAdmin(), getAdminOrderById(), getCurrentUserOrderById(), getCurrentUserOrders() (+18 more)

### Community 29 - "customers/mutations.ts"
Cohesion: 0.14
Nodes (23): addressUpdateSchema, authenticatedClient(), createCustomerAddress(), deleteCustomerAddress(), profileUpdateSchema, updateCurrentProfile(), updateCustomerAddress(), getAuthenticatedUser() (+15 more)

### Community 30 - "types/index.ts"
Cohesion: 0.11
Nodes (26): BlogCategory, BlogPost, AdminUser, BulkEmailRequest, Category, DiscountCode, EmailTemplate, InventoryAdjustment (+18 more)

### Community 31 - "reviews/mutations.ts"
Cohesion: 0.12
Nodes (26): createReview(), createReviewServer(), deleteOwnReview(), moderateReview(), moderateReviewServer(), MutationRow, requireAdmin(), requireUser() (+18 more)

### Community 32 - "templates.ts"
Cohesion: 0.09
Nodes (21): ContactEmailSchema, log, RESEND_API_KEY, LockoutRequestSchema, log, resend, RESEND_API_KEY, logger (+13 more)

### Community 33 - "compilerOptions"
Cohesion: 0.07
Nodes (27): compilerOptions, allowJs, allowSyntheticDefaultImports, esModuleInterop, incremental, isolatedModules, jsx, lib (+19 more)

### Community 34 - "useCheckout.ts"
Cohesion: 0.15
Nodes (25): ShippingMethod, useCheckout(), OrderSuccess(), Search(), AnalyticsProduct, formatProduct(), gtag(), ProductLike (+17 more)

### Community 35 - "compilerOptions"
Cohesion: 0.07
Nodes (26): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module (+18 more)

### Community 36 - "useGeolocation.ts"
Cohesion: 0.10
Nodes (22): ShippingAddress(), GeolocationState, NominatimResponse, reverseGeocode(), useGeolocation(), AreaMatch, findZoneForArea(), fuzzyMatchArea() (+14 more)

### Community 37 - "reviews/queries.ts"
Cohesion: 0.14
Nodes (23): getAdminReviews(), getCustomerReviewForProduct(), getCustomerReviews(), getProductReviews(), getProductReviewsServer(), getReviewSummary(), getReviewSummaryServer(), normalizeReview() (+15 more)

### Community 38 - "validation/schemas.ts"
Cohesion: 0.08
Nodes (24): AddressInput, AdminSignInInput, adminSignInSchema, CartItemInput, ContactFormInput, contactFormSchema, DiscountCodeInput, discountCodeSchema (+16 more)

### Community 39 - "order-delivered.tsx"
Cohesion: 0.08
Nodes (23): brandName, button, buttonContainer, container, content, deliveryBox, deliveryText, deliveryTitle (+15 more)

### Community 40 - "ProductRecommendations.tsx"
Cohesion: 0.13
Nodes (19): DEFAULT_TITLES, ProductRecommendations(), ProductRecommendationsProps, RecommendationType, TYPE_ICONS, SectionHeader(), SectionHeaderProps, addRecentlyViewedProduct() (+11 more)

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
Nodes (23): devDependencies, baseline-browser-mapping, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, postcss (+15 more)

### Community 45 - "supabase/types.ts"
Cohesion: 0.09
Nodes (14): DatabaseClient, OrderStockResult, ReservationResult, Product, ProductFiltersState, CompositeTypes, Constants, DatabaseWithoutInternals (+6 more)

### Community 46 - "Database"
Cohesion: 0.16
Nodes (17): calculateAvailability(), checkProductAvailability(), checkVariantAvailability(), DatabaseClient, getProductAvailability(), getProductInventory(), getProductInventoryStatus(), getVariantAvailability() (+9 more)

### Community 47 - "manifest.json"
Cohesion: 0.09
Nodes (21): background_color, categories, description, dir, display, handle_links, icons, id (+13 more)

### Community 48 - "Navigation.tsx"
Cohesion: 0.12
Nodes (11): framer-motion, NavLink, ThemeToggle(), useTheme(), CheckoutProgress(), CheckoutProgressProps, CheckoutStep, SearchBar() (+3 more)

### Community 49 - "send-phone-otp/index.ts"
Cohesion: 0.16
Nodes (11): AppError, createErrorResponse(), createRateLimitError(), createValidationError(), logger, SAFE_ERROR_MESSAGES, SafeErrorCode, withErrorHandling() (+3 more)

### Community 50 - "AuthContext.tsx"
Cohesion: 0.16
Nodes (15): AuthContext, AuthContextType, AuthProvider(), AuthState, UserRole, VALID_ROLES, RouteGuardProps, useAuth() (+7 more)

### Community 51 - "admin-products/index.ts"
Cohesion: 0.21
Nodes (19): destroyCloudinaryAssets(), extractCloudinaryPublicIdsFromImages(), fail(), ForbiddenError, handleCreateProduct(), handleDeleteProduct(), handler(), handleUpdateProduct() (+11 more)

### Community 52 - "products/queries.ts"
Cohesion: 0.15
Nodes (13): DatabaseClient, getFeaturedProducts(), getNewArrivalProducts(), listProducts(), CategoryRow, ProductImageRow, ProductListFilters, ProductListItem (+5 more)

### Community 53 - "ProductFilters.tsx"
Cohesion: 0.17
Nodes (14): @radix-ui/react-accordion, @radix-ui/react-slider, use-debounce, FAQ, ProductFiltersProps, AvailabilityOption, PRODUCT_SIZES, SortOption (+6 more)

### Community 54 - "Contact.tsx"
Cohesion: 0.16
Nodes (15): @radix-ui/react-slot, react-hook-form, contactFormSchema, ContactFormValues, FormControl, FormDescription, FormField(), FormFieldContext (+7 more)

### Community 55 - "useAdminProducts.ts"
Cohesion: 0.14
Nodes (16): ProductDialog(), slugify(), toDatetimeLocal(), IMAGES_KEY(), PRODUCTS_KEY, useAdminProducts(), useCreateProduct(), useDeleteProduct() (+8 more)

### Community 56 - "LUXEES Features – Detailed Documentation"
Cohesion: 0.11
Nodes (18): Admin Dashboard & Analytics, Advanced Discount System, Campaign Creation, Campaign Sending (Edge Function), CSV Import System, Dashboard Components, Discount Code Creation, Discount Validation During Checkout (+10 more)

### Community 57 - "Auth.tsx"
Cohesion: 0.22
Nodes (12): input-otp, Auth, Login2FAViewProps, maskPhone(), PhoneOtpModal(), PhoneOtpModalProps, otpSchema, signUpSchema (+4 more)

### Community 58 - "useCart.ts"
Cohesion: 0.18
Nodes (15): CartItem, clearGuestCart(), getGuestCart(), GuestCartItem, saveGuestCart(), useCart(), getSessionId(), useProductView() (+7 more)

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
Cohesion: 0.12
Nodes (16): scripts, build, build:dev, build:vite, dev, dev:vite, env:pull, env:pull:preview (+8 more)

### Community 65 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+7 more)

### Community 66 - "Admin Features"
Cohesion: 0.13
Nodes (15): Admin Account Settings, Admin Features, Advertisement Management, Analytics & Insights, Communication, Content Management, Customer Management, Dashboard & Analytics (+7 more)

### Community 67 - "docs/README.md"
Cohesion: 0.13
Nodes (14): API & Edge Functions, Conclusion, Development Workflow, Email System, Future Roadmap, Introduction, Inventory Management, 📚 LUXEES Documentation (+6 more)

### Community 68 - "PermissionGuard.tsx"
Cohesion: 0.25
Nodes (11): @casl/ability, @casl/react, AbilityProvider(), AbilityProviderProps, PermissionGuard(), PermissionGuardProps, useAbility(), Actions (+3 more)

### Community 69 - "carousel.tsx"
Cohesion: 0.17
Nodes (14): embla-carousel-react, Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext (+6 more)

### Community 70 - "legacy-app.tsx"
Cohesion: 0.16
Nodes (9): next, metadata, LegacyApp(), LegacyRouter, Theme, ThemeContext, ThemeContextType, ThemeProvider() (+1 more)

### Community 71 - "ui/loading.tsx"
Cohesion: 0.18
Nodes (13): ButtonLoader, CardSkeleton, ContentBlockSkeleton, ImageSkeleton, InlineLoader, PageLoader, ProductCardSkeleton, ProductGridSkeleton (+5 more)

### Community 72 - "product/types.ts"
Cohesion: 0.20
Nodes (11): Product, ProductFull, ProductImage, ProductView, ProductWithImages, ProductWithVariants, Review, ProductImageRow (+3 more)

### Community 73 - "useAuthFlow.ts"
Cohesion: 0.26
Nodes (13): AuthFlowStep, clearTransientOAuthParams(), readOAuthErrorFromHash(), useAuthFlow(), useCarrierDetect(), AUTH_PATHS, getDeviceScopedIdentifier(), isOAuthCallbackUrl() (+5 more)

### Community 74 - "queryClient.ts"
Cohesion: 0.19
Nodes (7): AppError, getErrorMessage(), NetworkError, NotFoundError, UnauthorizedError, ValidationError, queryClient

### Community 75 - "AdminCommandPalette.tsx"
Cohesion: 0.22
Nodes (12): cmdk, AdminCommandPalette(), Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput (+4 more)

### Community 76 - "CheckoutPage.tsx"
Cohesion: 0.18
Nodes (11): AppliedDiscount, CartItem, OrderSummary(), OrderSummaryProps, PaymentMethod(), CHECKOUT_STEPS, CheckoutContent(), formatPhoneForApi() (+3 more)

### Community 77 - "main.tsx"
Cohesion: 0.21
Nodes (9): @sentry/react, App(), EmployeeLayout, ALLOWED_ROLES, EmployeeLayout(), Props, SentryErrorBoundary, State (+1 more)

### Community 78 - "AdminDashboard.tsx"
Cohesion: 0.18
Nodes (10): AdminDashboard, DashboardData, DashboardStats, LowStockProduct, RecentOrder, useAdminDashboardStats(), AdminDashboard(), BASE_COLORS (+2 more)

### Community 79 - "lib/phone.ts"
Cohesion: 0.23
Nodes (10): CARRIER_STYLES, CarrierBadge(), CarrierBadgeProps, UseCarrierDetectReturn, getOperatorFromNumber(), normalizePhoneNumber(), Operator, OPERATOR_MAPPING (+2 more)

### Community 80 - "apiClient.ts"
Cohesion: 0.22
Nodes (10): ApiError, ApiResponse, calculateBackoffDelay(), DEFAULT_RETRY_CONFIG, executeSupabaseQuery(), isRetryableError(), parseError(), RetryConfig (+2 more)

### Community 81 - "Frontend"
Cohesion: 0.17
Nodes (12): Backend, Edge Functions, Frontend, PostgreSQL, Radix UI, React 19, shadcn/ui, Supabase (+4 more)

### Community 82 - "store/index.ts"
Cohesion: 0.21
Nodes (8): react-redux, @reduxjs/toolkit, useAppSelector, AppDispatch, RootState, filtersSlice, FiltersState, initialState

### Community 83 - "chart.tsx"
Cohesion: 0.23
Nodes (10): recharts, ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartTooltipContent, getPayloadConfigFromPayload() (+2 more)

### Community 84 - "DeliveryDashboard.tsx"
Cohesion: 0.18
Nodes (8): BulkTransitionResult, EMAILABLE_STATUSES, TransitionResult, Delivery, DeliveryCardProps, STATUS_FLOW, STATUS_LABELS, OrderEmailResult

### Community 86 - "Technical Features"
Cohesion: 0.18
Nodes (11): Accessibility, Form Handling & Validation, Frontend Architecture, Performance Optimization, PWA Features, Real-time Features, Security Features, SEO Features (+3 more)

### Community 87 - "User Roles"
Cohesion: 0.18
Nodes (11): Administrator, Authorization System, CASL Authorization, Customer, Customer Support, Delivery Employee, Operations Manager, Product Manager (+3 more)

### Community 88 - "Core Tables"
Cohesion: 0.18
Nodes (11): audit_logs, categories, Core Tables, Database Architecture, employees, order_items, orders, permissions (+3 more)

### Community 89 - "context-menu.tsx"
Cohesion: 0.18
Nodes (10): @radix-ui/react-context-menu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuRadioItem, ContextMenuSeparator, ContextMenuShortcut() (+2 more)

### Community 90 - "NotificationProvider.tsx"
Cohesion: 0.33
Nodes (9): NotificationPermissionBanner(), NotificationProvider(), NotificationOrderRow, requestNotificationPermission(), showBrowserNotification(), showToastNotification(), STATUS_MESSAGES, useOrderNotifications() (+1 more)

### Community 91 - "checkout.ts"
Cohesion: 0.20
Nodes (9): ContactInformationProps, SavedAddressSelector(), SavedAddressSelectorProps, ShippingAddressProps, CustomerAddress, areaValidator, CheckoutFormData, checkoutSchema (+1 more)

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

### Community 96 - "returns/data.ts"
Cohesion: 0.20
Nodes (8): findReturnOrder(), ReturnItemInsert, ReturnRequest, ReturnRequestInput, ReturnsClient, submitReturnRequest(), useReturns(), Returns()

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

### Community 101 - "EmployeeNavigation.tsx"
Cohesion: 0.31
Nodes (7): @radix-ui/react-avatar, baseNavItems, EmployeeNavigationProps, roleSpecificItems, Avatar, AvatarFallback, AvatarImage

### Community 102 - "navigation-menu.tsx"
Cohesion: 0.25
Nodes (8): @radix-ui/react-navigation-menu, NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList, NavigationMenuTrigger, navigationMenuTriggerStyle, NavigationMenuViewport

### Community 103 - "toggle-group.tsx"
Cohesion: 0.31
Nodes (7): @radix-ui/react-toggle, @radix-ui/react-toggle-group, ToggleGroup, ToggleGroupContext, ToggleGroupItem, Toggle, toggleVariants

### Community 104 - "csrf.ts"
Cohesion: 0.47
Nodes (7): addCSRFToBody(), generateCSRFToken(), getCSRFHeaders(), getCSRFToken(), regenerateCSRFToken(), useCSRF(), validateCSRFToken()

### Community 105 - "OptimizedImage.tsx"
Cohesion: 0.36
Nodes (8): isImagePreloaded(), getProductCardUrl(), getProductImageUrl(), generateBlurPlaceholder(), OptimizedImage, OptimizedImageProps, ProgressiveImage, ProgressiveImageProps

### Community 106 - "securityHeaders.ts"
Cohesion: 0.22
Nodes (3): CONTENT_SECURITY_POLICY, SECURITY_CONFIG, SECURITY_HEADERS

### Community 107 - "form.ts"
Cohesion: 0.22
Nodes (8): CheckoutFormData, ContactFormData, DiscountFormData, LoginFormData, ProductFormData, ProfileFormData, ReviewFormData, SignupFormData

### Community 108 - "LazyLoad.tsx"
Cohesion: 0.22
Nodes (3): SectionLoader(), ViewportLazy(), ViewportLazyProps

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

### Community 115 - "order-chat/data.ts"
Cohesion: 0.36
Nodes (7): getOrderMessages(), markOrderMessageRead(), markOrderMessagesRead(), OrderChatClient, OrderChatMessage, sendOrderMessage(), OrderChat()

### Community 116 - "Luxee Store — Replit Project"
Cohesion: 0.25
Nodes (7): Architecture, Key Environment Variables, Luxee Store — Replit Project, Overview, Running the App, Supabase Edge Functions, User Preferences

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

### Community 129 - "PromoBannerSlider.tsx"
Cohesion: 0.33
Nodes (6): defaultPromos, iconMap, PromoBanner, PromoBannerSlider(), SaleBannerRow, toPromoBanner()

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

### Community 136 - "usePageTracking.ts"
Cohesion: 0.33
Nodes (5): AppRoutes(), GtagFunction, usePageTracking(), Window, useRoutePreload()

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

### Community 163 - "scroll-area.tsx"
Cohesion: 0.50
Nodes (3): @radix-ui/react-scroll-area, ScrollArea, ScrollBar

### Community 164 - "resizable.tsx"
Cohesion: 0.50
Nodes (3): react-resizable-panels, ResizableHandle(), ResizablePanelGroup()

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

## Knowledge Gaps
- **1376 isolated node(s):** `VercelRequest`, `VercelResponse`, `$schema`, `style`, `rsc` (+1371 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1562 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@supabase/supabase-js` connect `@supabase/supabase-js` to `react`, `invokeEdgeFunction.ts`, `utils.ts`, `package.json`, `useAuth`, `lib/cart/types.ts`, `send-2fa-code/index.ts`, `getCorsHeaders`, `zod`, `orders/queries.ts`, `reviews/mutations.ts`, `templates.ts`, `reviews/queries.ts`, `send-order-confirmation/index.ts`, `supabase/types.ts`, `Database`, `supabase.ts`, `send-phone-otp/index.ts`, `AuthContext.tsx`, `admin-products/index.ts`, `products/queries.ts`, `useCart.ts`, `useAuthFlow.ts`, `returns/data.ts`, `newsletter-subscribe/index.ts`, `stripe-webhook/index.ts`, `order-chat/data.ts`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `lucide-react`, `cn`, `utils.ts`, `PromoBannerSlider.tsx`, `package.json`, `App.tsx`, `AdminBlog.tsx`, `useAuth`, `usePageTracking.ts`, `useVirtualization.ts`, `ProductDetail.tsx`, `Index.tsx`, `useAdminOrders.ts`, `formatCurrency`, `ProductBadge.tsx`, `usePhoneOtp.ts`, `button.tsx`, `Products.tsx`, `Footer.tsx`, `ImageUploadManager.tsx`, `useCheckout.ts`, `scroll-area.tsx`, `useGeolocation.ts`, `ProductRecommendations.tsx`, `ScrollToTop.tsx`, `usePagination.ts`, `Navigation.tsx`, `AuthContext.tsx`, `ProductFilters.tsx`, `Contact.tsx`, `Auth.tsx`, `useCart.ts`, `PermissionGuard.tsx`, `carousel.tsx`, `legacy-app.tsx`, `ui/loading.tsx`, `useAuthFlow.ts`, `AdminCommandPalette.tsx`, `CheckoutPage.tsx`, `main.tsx`, `AdminDashboard.tsx`, `lib/phone.ts`, `chart.tsx`, `DeliveryDashboard.tsx`, `context-menu.tsx`, `NotificationProvider.tsx`, `sheet.tsx`, `EmployeeNavigation.tsx`, `navigation-menu.tsx`, `toggle-group.tsx`, `OptimizedImage.tsx`, `LazyLoad.tsx`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **What connects `VercelRequest`, `VercelResponse`, `$schema` to the rest of the system?**
  _1376 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.06978021978021978 - nodes in this community are weakly interconnected._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.07738632941884975 - nodes in this community are weakly interconnected._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.040740740740740744 - nodes in this community are weakly interconnected._