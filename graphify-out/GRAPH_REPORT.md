# Graph Report - luxees  (2026-10-02)

## Corpus Check
- 455 files · ~300,239 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2835 nodes · 7383 edges · 166 communities (154 shown, 10 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dde752ae`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AdminBlog.tsx
- cn
- dependencies
- package.json
- react
- App.tsx
- lucide-react
- @supabase/supabase-js
- utils.ts
- ProductDetail.tsx
- rateLimit.ts
- button.tsx
- order-confirmation.tsx
- Navigation.tsx
- useAuth
- Review Moderation Quick Reference Guide
- Development & Deployment Guide — LUXE
- Index.tsx
- Footer.tsx
- badge.tsx
- ReviewForm.tsx
- Google OAuth Setup — LUXEES
- Products.tsx
- send-2fa-code/index.ts
- validation/schemas.ts
- CSV Import/Export Guide for Luxee Admin
- Verification & Test Guide — Admin Order System Audit (Phases 1–6)
- lib/logger.ts
- zod
- useStoreSettings
- templates.ts
- types/index.ts
- createLogger
- compilerOptions
- useAdminOrderActions.ts
- useGeolocation.ts
- useCheckout.ts
- TrackOrder.tsx
- formatCurrency
- order-delivered.tsx
- Auth.tsx
- ProductRecommendations.tsx
- order-shipped.tsx
- welcome.tsx
- manifest.json
- devDependencies
- queryClient.ts
- send-phone-otp/index.ts
- SearchBar.tsx
- admin-products/index.ts
- compilerOptions
- navigation-menu.tsx
- ProductFilters.tsx
- ImageUploadManager.tsx
- LUXEES Features – Detailed Documentation
- useAdminProducts.ts
- useCart.ts
- ambient.d.ts
- Master Feature Inventory - LUXEES E-Commerce Platform
- Supabase Storage Setup — Luxees Admin Dashboard
- loading.tsx
- useAuthFlow.ts
- components.json
- Hardcoded Content Audit — luxees
- compilerOptions
- Admin Features
- README.md
- carousel.tsx
- ShippingAddress.tsx
- product/types.ts
- getCorsHeaders
- AdminCommandPalette.tsx
- main.tsx
- lib/phone.ts
- supabase/types.ts
- menubar.tsx
- store/index.ts
- useAdminOrders.ts
- apiClient.ts
- constants.ts
- Frontend
- scripts
- form.tsx
- chart.tsx
- SafeStorage
- Technical Features
- User Roles
- Core Tables
- useOrderNotifications.ts
- imports
- compilerOptions
- Luxee Store — Architecture & System Design
- 5. EXTERNAL INTEGRATIONS
- sheet.tsx
- CheckoutPage.tsx
- api.ts
- Database Schema Overview
- Luxee Store — Admin Order System: Audit Findings & Fix Plan
- Customer-Facing Features
- CartContext.tsx
- csrf.ts
- OptimizedImage.tsx
- form.ts
- newsletter-subscribe/index.ts
- Logger
- _shared/sentry.ts
- product.ts
- Authentication & 2FA
- Luxee Store — Replit Project
- ErrorBoundary
- order/types.ts
- csv.ts
- Edge Functions Reference
- Performance Strategy
- 8. CONFIGURATION & ENVIRONMENT
- Multi-Step Checkout
- Customer Features
- Admin Features
- cart/types.ts
- useAdminDashboardStats.ts
- Security Architecture
- 1. PROJECT TYPE & PURPOSE
- Product Discovery & Recommendations
- Integration Features
- Supported Methods
- redis.ts
- usePageTracking.ts
- useVirtualization.ts
- vercel.json
- Core Architecture Layers
- Quick Reference
- Technology Stack
- LUXES Codebase Detailed Inventory
- 10. DOCUMENTATION
- 2. ALL API ROUTES & ENDPOINTS
- 3. DATABASE MODELS & SCHEMA
- Architecture Principles
- domUtils.ts
- ProductStructuredData.tsx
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
- radio-group.tsx
- scroll-area.tsx
- Deployment Guide
- Environment Variables
- Monitoring & Analytics
- Payment Processing
- Verification.md
- progress.tsx
- ScrollToTop.tsx
- usePagination.ts
- sonner.tsx
- vite-env.d.ts
- z

## God Nodes (most connected - your core abstractions)
1. `cn()` - 258 edges
2. `react` - 185 edges
3. `lucide-react` - 139 edges
4. `supabase` - 106 edges
5. `Button` - 97 edges
6. `sonner` - 85 edges
7. `formatCurrency()` - 77 edges
8. `useAuth()` - 62 edges
9. `react-router-dom` - 60 edges
10. `Logger` - 60 edges

## Surprising Connections (you probably didn't know these)
- `RequireAuth()` --calls--> `useAuth()`  [EXTRACTED]
  src/pages/CheckoutPage.tsx → src/app/providers/AuthContext.tsx
- `AlertTitle` --calls--> `cn()`  [EXTRACTED]
  src/shared/ui/alert.tsx → src/shared/lib/utils.ts
- `Carousel` --calls--> `cn()`  [EXTRACTED]
  src/shared/ui/carousel.tsx → src/shared/lib/utils.ts
- `Command` --calls--> `cn()`  [EXTRACTED]
  src/shared/ui/command.tsx → src/shared/lib/utils.ts
- `CommandShortcut()` --calls--> `cn()`  [EXTRACTED]
  src/shared/ui/command.tsx → src/shared/lib/utils.ts

## Import Cycles
- None detected.

## Communities (166 total, 10 thin omitted)

### Community 0 - "AdminBlog.tsx"
Cohesion: 0.08
Nodes (57): gateLoadingMessages, RouteGuard(), DiscountCodeDialog(), blogPostFormSchema, BlogPostFormValues, BlogPostRow, RichTextEditorProps, StatusFilter (+49 more)

### Community 1 - "cn"
Cohesion: 0.05
Nodes (68): @radix-ui/react-context-menu, @radix-ui/react-dropdown-menu, @radix-ui/react-tooltip, react-resizable-panels, vaul, SidebarBody, AccountSettings(), RichTextEditor() (+60 more)

### Community 2 - "dependencies"
Cohesion: 0.03
Nodes (71): dependencies, @casl/ability, @casl/react, class-variance-authority, clsx, cmdk, date-fns, dompurify (+63 more)

### Community 3 - "package.json"
Cohesion: 0.04
Nodes (56): name, overrides, serialize-javascript, private, type, version, baseline-browser-mapping, clsx (+48 more)

### Community 4 - "react"
Cohesion: 0.11
Nodes (38): react, DeliveryAssignmentDialogProps, DeliveryUser, DiscountCodeData, DiscountCodeDialogProps, discountCodeSchema, applicationSchema, JobApplicationDialogProps (+30 more)

### Community 5 - "App.tsx"
Cohesion: 0.03
Nodes (58): AboutUs, AccountSettings, AddressOnboarding, AdminAbandonedCarts, AdminAccountSettings, AdminAdvertisements, AdminAnalytics, AdminBlog (+50 more)

### Community 6 - "lucide-react"
Cohesion: 0.13
Nodes (31): lucide-react, sonner, NotificationPrefs, PreferenceItemProps, JobApplicationDialog(), PaymentSettings(), ShippingMethod, StoreSettings() (+23 more)

### Community 7 - "@supabase/supabase-js"
Cohesion: 0.06
Nodes (27): @supabase/supabase-js, supabase, log, log, RateLimitRequest, RateLimitResponse, log, logger (+19 more)

### Community 8 - "utils.ts"
Cohesion: 0.12
Nodes (28): date-fns, @tanstack/react-query, AdminLayout(), AdminLayoutProps, NavGroup, NavItem, SidebarContentProps, BestDealsProps (+20 more)

### Community 9 - "ProductDetail.tsx"
Cohesion: 0.07
Nodes (34): @radix-ui/react-visually-hidden, ProductDetail, getEffectivePrice(), getEffectiveUnitPrice(), isSaleActive(), SaleCandidate, VariantCandidate, CartSkeleton() (+26 more)

### Community 10 - "rateLimit.ts"
Cohesion: 0.09
Nodes (35): CheckoutItemSchema, CheckoutRequest, CheckoutRequestSchema, findAuthUserIdByEmail(), getEffectivePrice(), GuestShippingSchema, handler(), INTERNAL_FUNCTION_SECRET (+27 more)

### Community 11 - "button.tsx"
Cohesion: 0.09
Nodes (30): react-day-picker, ProductWithCategory, ReviewWithProduct, ProfileRow, UserCartRow, UserOrderRow, UserWishlistRow, BlogPost (+22 more)

### Community 12 - "order-confirmation.tsx"
Cohesion: 0.05
Nodes (40): addressBox, addressText, codNotice, codText, container, content, deliveryBox, deliveryText (+32 more)

### Community 13 - "Navigation.tsx"
Cohesion: 0.11
Nodes (25): framer-motion, react-router-dom, MobileBottomNav, NavItem, Navigation(), NavLink, ThemeToggle(), useCart() (+17 more)

### Community 14 - "useAuth"
Cohesion: 0.07
Nodes (29): AdminAuth, EmployeeLayout, ALLOWED_ROLES, EmployeeLayout(), AuthContext, AuthContextType, AuthState, useAuth() (+21 more)

### Community 15 - "Review Moderation Quick Reference Guide"
Cohesion: 0.05
Nodes (37): Approval Email, Approve a Review, Approve Multiple Reviews, Audit Trail, Best Practices, Bulk action failed, Bulk Moderation, Can't approve/reject (+29 more)

### Community 16 - "Development & Deployment Guide — LUXE"
Cohesion: 0.06
Nodes (35): Available Scripts, Database, Deploying, Deploying Edge Functions, Deployment (Vercel), Dev Server Not Showing in Preview, Development & Deployment Guide — LUXE, Environment Variables (+27 more)

### Community 17 - "Index.tsx"
Cohesion: 0.07
Nodes (21): Index, AccessibilityNav(), BestDeals(), DBProduct, BreadcrumbSchema, generateOrganizationSchema(), OrganizationSchema, ProductSchema (+13 more)

### Community 18 - "Footer.tsx"
Cohesion: 0.09
Nodes (21): Footer(), FooterColumn, FooterLink, FooterProps, SocialLink, staticFooterLinks, staticTrustFeatures, TrustFeature (+13 more)

### Community 19 - "badge.tsx"
Cohesion: 0.09
Nodes (25): RealtimeIndicator(), RealtimeIndicatorProps, OrderTrackingBadge(), OrderTrackingBadgeProps, DashboardData, LowStockProduct, RecentOrder, useEmployeeDashboard() (+17 more)

### Community 20 - "ReviewForm.tsx"
Cohesion: 0.10
Nodes (25): @casl/ability, @casl/react, AbilityProvider(), AbilityProviderProps, PaymentMethod(), PaymentMethodProps, PermissionGuard(), PermissionGuardProps (+17 more)

### Community 21 - "Google OAuth Setup — LUXEES"
Cohesion: 0.06
Nodes (31): 1) Google Cloud, 2) Supabase Provider, 3) Supabase URL Configuration, 4) Frontend Environment, 5) Smoke Test, 6) If It Fails, Auth Quickstart (Google + Supabase), Security (+23 more)

### Community 22 - "Products.tsx"
Cohesion: 0.11
Nodes (27): Products, ProductGridSkeleton(), ActiveFilterTags(), ActiveFilterTagsProps, ProductFilters, getColumns(), Product, SmartProductGrid (+19 more)

### Community 23 - "send-2fa-code/index.ts"
Cohesion: 0.08
Nodes (17): AuthGateValue, logger, SupabaseEnv, logger, SendCodeSchema, SupabaseEnv, logger, SendVerificationSchema (+9 more)

### Community 24 - "validation/schemas.ts"
Cohesion: 0.06
Nodes (30): usePhoneOtp(), UsePhoneOtpOptions, UsePhoneOtpReturn, AddressInput, addressSchema, AdminSignInInput, CartItemInput, ContactFormInput (+22 more)

### Community 25 - "CSV Import/Export Guide for Luxee Admin"
Cohesion: 0.06
Nodes (30): Batch Processing, Best Practices, Bulk Operations, Category, CSV Format Rules, CSV Import/Export Guide for Luxee Admin, Export Format, Export Products (+22 more)

### Community 26 - "Verification & Test Guide — Admin Order System Audit (Phases 1–6)"
Cohesion: 0.06
Nodes (30): 0. How to use this guide, Final summary, Known identities, Phase 1 — Security (RPCs are staff-only), Phase 2 — Silent stock-update failure is now surfaced, Phase 3 — Idempotency guards, Phase 4 — Real payment fields (no more fabricated labels), Phase 5 — Tracking number consistency (bulk vs single) (+22 more)

### Community 27 - "lib/logger.ts"
Cohesion: 0.09
Nodes (15): ProductBadgeProps, Favorite, ReturnRequestData, useReturns(), PostgresChangesFilter, useRealtimeSubscription(), UseRealtimeSubscriptionOptions, Returns() (+7 more)

### Community 28 - "zod"
Cohesion: 0.09
Nodes (21): zod, BulkEmailRequestSchema, log, resend, RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, supabaseClient (+13 more)

### Community 29 - "useStoreSettings"
Cohesion: 0.11
Nodes (21): defaultSettings, StoreSettingRow, StoreSettings, StoreSettingsContext, StoreSettingsContextType, StoreSettingsProvider(), useStoreSettings(), AboutUs() (+13 more)

### Community 30 - "templates.ts"
Cohesion: 0.09
Nodes (21): ContactEmailSchema, log, RESEND_API_KEY, LockoutRequestSchema, log, resend, RESEND_API_KEY, logger (+13 more)

### Community 31 - "types/index.ts"
Cohesion: 0.12
Nodes (24): BlogCategory, BlogPost, CustomerAddress, Notification, NotificationPreferences, Profile, User2FACode, User2FASettings (+16 more)

### Community 32 - "createLogger"
Cohesion: 0.12
Nodes (22): handler(), INTERNAL_SECRET, log, resend, Check2FARequest, logger, EmailRequestSchema, getCorsHeadersForRequest() (+14 more)

### Community 33 - "compilerOptions"
Cohesion: 0.07
Nodes (26): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module (+18 more)

### Community 34 - "useAdminOrderActions.ts"
Cohesion: 0.14
Nodes (22): DeliveryAssignmentDialog(), OrderDetailsDialog(), BulkTransitionResult, EMAILABLE_STATUSES, sendTransitionEmails(), TransitionResult, useAdminOrderActions(), useAdminOrderTracking() (+14 more)

### Community 35 - "useGeolocation.ts"
Cohesion: 0.10
Nodes (22): ShippingAddress(), GeolocationState, NominatimResponse, reverseGeocode(), useGeolocation(), AreaMatch, findZoneForArea(), fuzzyMatchArea() (+14 more)

### Community 36 - "useCheckout.ts"
Cohesion: 0.15
Nodes (24): ShippingMethod, useCheckout(), OrderSuccess(), Search(), AnalyticsProduct, formatProduct(), gtag(), ProductLike (+16 more)

### Community 37 - "TrackOrder.tsx"
Cohesion: 0.10
Nodes (19): @radix-ui/react-avatar, TrackOrder, AdminUser, AdminUsersResult, baseNavItems, EmployeeNavigationProps, roleSpecificItems, Message (+11 more)

### Community 38 - "formatCurrency"
Cohesion: 0.09
Nodes (23): ShippingSettings(), DeliveryMethod(), DeliveryMethodProps, ShippingMethod, AppliedDiscount, CartItem, OrderSummary(), OrderSummaryProps (+15 more)

### Community 39 - "order-delivered.tsx"
Cohesion: 0.08
Nodes (23): brandName, button, buttonContainer, container, content, deliveryBox, deliveryText, deliveryTitle (+15 more)

### Community 40 - "Auth.tsx"
Cohesion: 0.18
Nodes (16): input-otp, Auth, EmailTwoFactorSetup(), Login2FAView(), Login2FAViewProps, maskPhone(), PhoneOtpModal(), PhoneOtpModalProps (+8 more)

### Community 41 - "ProductRecommendations.tsx"
Cohesion: 0.13
Nodes (19): DEFAULT_TITLES, FBTBundle(), ProductRecommendations(), ProductRecommendationsProps, RecommendationType, TYPE_ICONS, SectionHeader(), SectionHeaderProps (+11 more)

### Community 42 - "order-shipped.tsx"
Cohesion: 0.08
Nodes (22): brandName, button, container, content, deliveryBox, deliveryText, deliveryTitle, emoji (+14 more)

### Community 43 - "welcome.tsx"
Cohesion: 0.08
Nodes (22): button, buttonContainer, container, content, deliveryInfoBox, deliveryText, emoji, footer (+14 more)

### Community 44 - "manifest.json"
Cohesion: 0.09
Nodes (21): background_color, categories, description, dir, display, handle_links, icons, id (+13 more)

### Community 45 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, baseline-browser-mapping, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, postcss (+13 more)

### Community 46 - "queryClient.ts"
Cohesion: 0.15
Nodes (12): AuthProvider(), useAuth(), UseAuthReturn, AppError, getErrorMessage(), NetworkError, NotFoundError, UnauthorizedError (+4 more)

### Community 47 - "send-phone-otp/index.ts"
Cohesion: 0.16
Nodes (11): AppError, createErrorResponse(), createRateLimitError(), createValidationError(), logger, SAFE_ERROR_MESSAGES, SafeErrorCode, withErrorHandling() (+3 more)

### Community 48 - "SearchBar.tsx"
Cohesion: 0.13
Nodes (15): DesktopSearchBar(), MobileSearchOverlay(), popularCategories, sanitizeSearchQuery(), SearchBar(), SearchBarProps, SearchSuggestion, trendingSearches (+7 more)

### Community 49 - "admin-products/index.ts"
Cohesion: 0.21
Nodes (19): destroyCloudinaryAssets(), extractCloudinaryPublicIdsFromImages(), fail(), ForbiddenError, handleCreateProduct(), handleDeleteProduct(), handler(), handleUpdateProduct() (+11 more)

### Community 50 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, allowSyntheticDefaultImports, esModuleInterop, module, moduleResolution, noImplicitAny, noUnusedLocals (+11 more)

### Community 51 - "navigation-menu.tsx"
Cohesion: 0.13
Nodes (16): class-variance-authority, @radix-ui/react-navigation-menu, @radix-ui/react-toggle, @radix-ui/react-toggle-group, NavigationMenu, NavigationMenuContent, NavigationMenuIndicator, NavigationMenuList (+8 more)

### Community 52 - "ProductFilters.tsx"
Cohesion: 0.17
Nodes (14): @radix-ui/react-accordion, @radix-ui/react-slider, use-debounce, FAQ, ProductFiltersProps, AvailabilityOption, PRODUCT_SIZES, SortOption (+6 more)

### Community 53 - "ImageUploadManager.tsx"
Cohesion: 0.16
Nodes (16): ImageUploadManager(), ImageUploadManagerProps, isFiniteNumber(), UploadedImage, AdminAdvertisements(), AdminBlog(), generateSlug(), buildCloudinaryUrl() (+8 more)

### Community 54 - "LUXEES Features – Detailed Documentation"
Cohesion: 0.11
Nodes (18): Admin Dashboard & Analytics, Advanced Discount System, Campaign Creation, Campaign Sending (Edge Function), CSV Import System, Dashboard Components, Discount Code Creation, Discount Validation During Checkout (+10 more)

### Community 55 - "useAdminProducts.ts"
Cohesion: 0.15
Nodes (15): ProductDialog(), slugify(), toDatetimeLocal(), IMAGES_KEY(), PRODUCTS_KEY, useAdminProducts(), useCreateProduct(), useDeleteProduct() (+7 more)

### Community 56 - "useCart.ts"
Cohesion: 0.18
Nodes (15): CartItem, clearGuestCart(), getGuestCart(), GuestCartItem, saveGuestCart(), useCart(), getSessionId(), useProductView() (+7 more)

### Community 57 - "ambient.d.ts"
Cohesion: 0.11
Nodes (9): Resend, std/http/server.ts, Stripe, StripeCharge, StripeCheckoutSession, StripeDispute, StripeEvent, StripePaymentIntent (+1 more)

### Community 58 - "Master Feature Inventory - LUXEES E-Commerce Platform"
Cohesion: 0.12
Nodes (15): Authentication & Authorization, Authentication Methods, Authorization & Permissions, Backend Services, Data Models, Database Functions (PL/pgSQL), Database & ORM, Deployment & Hosting (+7 more)

### Community 59 - "Supabase Storage Setup — Luxees Admin Dashboard"
Cohesion: 0.12
Nodes (16): Debugging Commands, Key Files Reference, Migration 5a — Create `products` table, Migration 5b — Create `product_images` table, Migration 5c — Create storage bucket, Step 10 — Troubleshooting, Step 1 — Install Supabase CLI, Step 2 — Login to Supabase (+8 more)

### Community 60 - "loading.tsx"
Cohesion: 0.18
Nodes (14): ButtonLoader, CardSkeleton, ContentBlockSkeleton, ImageSkeleton, InlineLoader, PageLoader, ProductCardSkeleton, ProductGridSkeleton (+6 more)

### Community 61 - "useAuthFlow.ts"
Cohesion: 0.23
Nodes (15): AuthFlowStep, clearTransientOAuthParams(), readOAuthErrorFromHash(), useAuthFlow(), AUTH_PATHS, getDeviceScopedIdentifier(), getFunctionAuthHeaders(), getFunctionAuthHeadersFromClient() (+7 more)

### Community 62 - "components.json"
Cohesion: 0.12
Nodes (15): aliases, components, hooks, lib, ui, utils, rsc, $schema (+7 more)

### Community 63 - "Hardcoded Content Audit — luxees"
Cohesion: 0.12
Nodes (15): 10. Confirmed bugs / inconsistencies (action items, not just content), 1. Store-wide brand/config source of truth, 2. Homepage & marketing layer, 3. About / legal / support pages, 4. Product pages & catalog, 5. Cart & checkout, 6. Admin panel, 7. Auth / account / misc pages (+7 more)

### Community 64 - "compilerOptions"
Cohesion: 0.12
Nodes (15): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+7 more)

### Community 65 - "Admin Features"
Cohesion: 0.13
Nodes (15): Admin Account Settings, Admin Features, Advertisement Management, Analytics & Insights, Communication, Content Management, Customer Management, Dashboard & Analytics (+7 more)

### Community 66 - "README.md"
Cohesion: 0.13
Nodes (14): API & Edge Functions, Conclusion, Development Workflow, Email System, Future Roadmap, Introduction, Inventory Management, 📚 LUXEES Documentation (+6 more)

### Community 67 - "carousel.tsx"
Cohesion: 0.17
Nodes (14): embla-carousel-react, Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext (+6 more)

### Community 68 - "ShippingAddress.tsx"
Cohesion: 0.22
Nodes (10): react-hook-form, ContactInformationProps, SavedAddressSelector(), SavedAddressSelectorProps, ShippingAddressProps, CustomerAddress, areaValidator, CheckoutFormData (+2 more)

### Community 69 - "product/types.ts"
Cohesion: 0.20
Nodes (11): Product, ProductFull, ProductImage, ProductView, ProductWithImages, ProductWithVariants, Review, ProductImageRow (+3 more)

### Community 70 - "getCorsHeaders"
Cohesion: 0.14
Nodes (10): log, RateLimitRequestSchema, getCorsHeaders(), log, SafeParseResult, SafeParseSchema, ValidationConfig, withValidation() (+2 more)

### Community 71 - "AdminCommandPalette.tsx"
Cohesion: 0.22
Nodes (12): cmdk, AdminCommandPalette(), Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput (+4 more)

### Community 72 - "main.tsx"
Cohesion: 0.19
Nodes (10): @sentry/react, App(), Props, SentryErrorBoundary, State, Theme, ThemeContext, ThemeContextType (+2 more)

### Community 73 - "lib/phone.ts"
Cohesion: 0.21
Nodes (11): CARRIER_STYLES, CarrierBadge(), CarrierBadgeProps, useCarrierDetect(), UseCarrierDetectReturn, getOperatorFromNumber(), normalizePhoneNumber(), Operator (+3 more)

### Community 74 - "supabase/types.ts"
Cohesion: 0.14
Nodes (11): Product, ProductFiltersState, CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json (+3 more)

### Community 75 - "menubar.tsx"
Cohesion: 0.15
Nodes (12): @radix-ui/react-menubar, Menubar, MenubarCheckboxItem, MenubarContent, MenubarItem, MenubarLabel, MenubarRadioItem, MenubarSeparator (+4 more)

### Community 76 - "store/index.ts"
Cohesion: 0.19
Nodes (9): react-redux, @reduxjs/toolkit, useAppSelector, AppDispatch, RootState, store, filtersSlice, FiltersState (+1 more)

### Community 77 - "useAdminOrders.ts"
Cohesion: 0.23
Nodes (11): AdminOrdersFilters, AdminOrdersResult, buildOrdersQuery(), buildSearchFilter(), fetchAdminOrdersPage(), fetchAllAdminOrders(), ORDERS_PER_PAGE, useAdminOrders() (+3 more)

### Community 78 - "apiClient.ts"
Cohesion: 0.22
Nodes (10): ApiError, ApiResponse, calculateBackoffDelay(), DEFAULT_RETRY_CONFIG, executeSupabaseQuery(), isRetryableError(), parseError(), RetryConfig (+2 more)

### Community 79 - "constants.ts"
Cohesion: 0.15
Nodes (12): API_CONFIG, CART, CONTACT_FORM, ORDER_STATUS, OrderStatus, PAGINATION, PASSWORD, RATE_LIMIT (+4 more)

### Community 80 - "Frontend"
Cohesion: 0.17
Nodes (12): Backend, Edge Functions, Frontend, PostgreSQL, Radix UI, React 19, shadcn/ui, Supabase (+4 more)

### Community 81 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, build:dev, dev, env:pull, env:pull:preview, env:pull:production, env:sync (+4 more)

### Community 82 - "form.tsx"
Cohesion: 0.23
Nodes (11): @radix-ui/react-label, @radix-ui/react-slot, FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItemContext, FormItemContextValue (+3 more)

### Community 83 - "chart.tsx"
Cohesion: 0.23
Nodes (10): recharts, ChartConfig, ChartContainer, ChartContext, ChartContextProps, ChartLegendContent, ChartTooltipContent, getPayloadConfigFromPayload() (+2 more)

### Community 85 - "Technical Features"
Cohesion: 0.18
Nodes (11): Accessibility, Form Handling & Validation, Frontend Architecture, Performance Optimization, PWA Features, Real-time Features, Security Features, SEO Features (+3 more)

### Community 86 - "User Roles"
Cohesion: 0.18
Nodes (11): Administrator, Authorization System, CASL Authorization, Customer, Customer Support, Delivery Employee, Operations Manager, Product Manager (+3 more)

### Community 87 - "Core Tables"
Cohesion: 0.18
Nodes (11): audit_logs, categories, Core Tables, Database Architecture, employees, order_items, orders, permissions (+3 more)

### Community 88 - "useOrderNotifications.ts"
Cohesion: 0.31
Nodes (9): NotificationPreferences(), NotificationPermissionBanner(), NotificationProvider(), NotificationOrderRow, requestNotificationPermission(), showBrowserNotification(), showToastNotification(), STATUS_MESSAGES (+1 more)

### Community 89 - "imports"
Cohesion: 0.18
Nodes (10): compilerOptions, lib, strict, imports, resend, std/, stripe, @supabase/supabase-js (+2 more)

### Community 90 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, allowImportingTsExtensions, ignoreDeprecations, lib, module, moduleResolution, noEmit, strict (+2 more)

### Community 91 - "Luxee Store — Architecture & System Design"
Cohesion: 0.20
Nodes (9): Components Reference, Core Principles, Directory Structure, Engineering Philosophy, Hooks Reference, Key Shared Components, Luxee Store — Architecture & System Design, Routing & Code Splitting (+1 more)

### Community 92 - "5. EXTERNAL INTEGRATIONS"
Cohesion: 0.20
Nodes (10): 5. EXTERNAL INTEGRATIONS, Analytics, Authentication (OAuth), Caching & Rate Limiting, Database & Backend, Email Delivery, Error Tracking, Hosting (+2 more)

### Community 93 - "sheet.tsx"
Cohesion: 0.22
Nodes (9): @radix-ui/react-dialog, SheetContent, SheetContentProps, SheetDescription, SheetFooter(), SheetHeader(), SheetOverlay, SheetTitle (+1 more)

### Community 94 - "CheckoutPage.tsx"
Cohesion: 0.24
Nodes (7): CheckoutProgress(), CheckoutProgressProps, CheckoutStep, CHECKOUT_STEPS, CheckoutContent(), formatPhoneForApi(), RequireAuth()

### Community 95 - "api.ts"
Cohesion: 0.20
Nodes (9): ApiResponse, FileUploadResponse, PaginatedResponse, RateLimitResponse, RecommendationsResponse, SearchSuggestion, StripeCheckoutResponse, SupabaseError (+1 more)

### Community 96 - "Database Schema Overview"
Cohesion: 0.22
Nodes (9): Audit & Tracking, Auth & Security, Collections & Marketing, Content & Communication, Core E-commerce Tables, Database Schema Overview, Discounts & Sales, Shipping & Fulfillment (+1 more)

### Community 97 - "Luxee Store — Admin Order System: Audit Findings & Fix Plan"
Cohesion: 0.22
Nodes (8): How to run this with OpenCode, Luxee Store — Admin Order System: Audit Findings & Fix Plan, 🔴 Phase 1 — Security hole (fix first, before anything else), 🔴 Phase 2 — Silent failure: order status changes even when stock update fails, 🟠 Phase 3 — No idempotency guard on stock RPCs, 🟠 Phase 4 — "Payment status" is fabricated, not real, 🟡 Phase 5 — Validation inconsistency between single and bulk actions, 🟡 Phase 6 — Inventory audit trail is incomplete

### Community 98 - "Customer-Facing Features"
Cohesion: 0.22
Nodes (9): Checkout & Payment, Content Pages, Customer Account & Settings, Customer-Facing Features, Orders & Tracking, Product Discovery & Browsing, Product Reviews & Ratings, Promotional Features (+1 more)

### Community 99 - "CartContext.tsx"
Cohesion: 0.31
Nodes (8): CartContext, CartContextType, CartItem, CartProvider(), clearGuestCart(), getGuestCart(), PendingOperation, saveGuestCart()

### Community 100 - "csrf.ts"
Cohesion: 0.47
Nodes (7): addCSRFToBody(), generateCSRFToken(), getCSRFHeaders(), getCSRFToken(), regenerateCSRFToken(), useCSRF(), validateCSRFToken()

### Community 101 - "OptimizedImage.tsx"
Cohesion: 0.36
Nodes (8): isImagePreloaded(), getProductCardUrl(), getProductImageUrl(), generateBlurPlaceholder(), OptimizedImage, OptimizedImageProps, ProgressiveImage, ProgressiveImageProps

### Community 102 - "form.ts"
Cohesion: 0.22
Nodes (8): CheckoutFormData, ContactFormData, DiscountFormData, LoginFormData, ProductFormData, ProfileFormData, ReviewFormData, SignupFormData

### Community 103 - "newsletter-subscribe/index.ts"
Cohesion: 0.22
Nodes (5): corsHeaders, log, RateLimitRecord, RateLimitResult, subscribeSchema

### Community 105 - "_shared/sentry.ts"
Cohesion: 0.36
Nodes (8): captureException(), captureMessage(), log, parseStackTrace(), sanitizeExtra(), sendToSentry(), SENTRY_DSN, SentryEvent

### Community 106 - "product.ts"
Cohesion: 0.39
Nodes (7): buildHtml(), escapeHtml(), fetchSupabase(), getImageOptimizedUrl(), handler(), VercelRequest, VercelResponse

### Community 107 - "Authentication & 2FA"
Cohesion: 0.25
Nodes (8): Authentication & 2FA, Method 1: Email/Password Authentication, Method 2: Google OAuth 2.0, Method 3: Two-Factor Authentication (2FA), Option A: Email OTP, Option B: TOTP (Authenticator App), Overview, Session Management

### Community 108 - "Luxee Store — Replit Project"
Cohesion: 0.25
Nodes (7): Architecture, Key Environment Variables, Luxee Store — Replit Project, Overview, Running the App, Supabase Edge Functions, User Preferences

### Community 110 - "order/types.ts"
Cohesion: 0.29
Nodes (7): Order, OrderItem, OrderStatus, OrderWithItems, ReturnItem, ReturnRequest, ReturnStatus

### Community 111 - "csv.ts"
Cohesion: 0.32
Nodes (7): AdminOrder, buildOrdersCsv(), CSV_HEADERS, downloadOrdersCsv(), escapeCsv(), formatExportFilename(), pad2()

### Community 112 - "Edge Functions Reference"
Cohesion: 0.29
Nodes (7): Admin & Operations, Authentication & 2FA, Edge Functions Reference, Email & Notifications, Payments & Checkout, Products & Content, Scheduled / Internal

### Community 113 - "Performance Strategy"
Cohesion: 0.29
Nodes (7): Caching, Code Splitting, Debouncing, Image Loading, Memoization, Performance Strategy, Virtual Scrolling

### Community 114 - "8. CONFIGURATION & ENVIRONMENT"
Cohesion: 0.29
Nodes (7): 8. CONFIGURATION & ENVIRONMENT, Build & Development Configuration, Environment Variables (Edge Functions/Backend), Environment Variables (Frontend), Feature Flags & Store Configuration, PWA Configuration, Security Headers

### Community 115 - "Multi-Step Checkout"
Cohesion: 0.29
Nodes (7): Multi-Step Checkout, Order Creation (Backend Flow), Overview, Step 1: Contact Information, Step 2: Shipping Address, Step 3: Delivery Method, Step 4: Payment Method & Summary

### Community 116 - "Customer Features"
Cohesion: 0.29
Nodes (7): Account Management, Checkout, Customer Features, Order Tracking, Product Discovery, Shopping Cart, Wishlist

### Community 117 - "Admin Features"
Cohesion: 0.29
Nodes (7): Admin Features, Analytics, Dashboard, Employee Management, Marketing, Order Management, Product Management

### Community 118 - "cart/types.ts"
Cohesion: 0.38
Nodes (6): AddToCartParams, CartItem, CartItemDisplay, CartItemWithProduct, UpdateCartParams, ProductVariant

### Community 119 - "useAdminDashboardStats.ts"
Cohesion: 0.29
Nodes (6): DashboardData, DashboardStats, LowStockProduct, RecentOrder, useAdminDashboardStats(), AdminDashboard()

### Community 120 - "Security Architecture"
Cohesion: 0.33
Nodes (6): Application Layer, Content Security, Database Layer, Input Validation, Rate Limiting, Security Architecture

### Community 121 - "1. PROJECT TYPE & PURPOSE"
Cohesion: 0.33
Nodes (6): 1. PROJECT TYPE & PURPOSE, Build Configuration, Documentation Files, Key Features, Overview, Project Type

### Community 122 - "Product Discovery & Recommendations"
Cohesion: 0.33
Nodes (6): Components Involved, Feature 1: Intelligent Product Filtering, Feature 2: AI-Powered Product Recommendations, Hooks & Services, Overview, Product Discovery & Recommendations

### Community 123 - "Integration Features"
Cohesion: 0.33
Nodes (6): Analytics Integration, Caching Integration, Email Delivery Integration, Error Tracking Integration, Integration Features, Payment Integration

### Community 124 - "Supported Methods"
Cohesion: 0.33
Nodes (6): Authentication Flow, Authentication System, Email Authentication, Google OAuth, Supported Methods, Two Factor Authentication

### Community 125 - "redis.ts"
Cohesion: 0.47
Nodes (5): @upstash/redis, getRedis(), invalidateCache(), log, withCache()

### Community 126 - "usePageTracking.ts"
Cohesion: 0.33
Nodes (5): AppRoutes(), GtagFunction, usePageTracking(), Window, useRoutePreload()

### Community 127 - "useVirtualization.ts"
Cohesion: 0.33
Nodes (3): GridVirtualizationOptions, VirtualizationOptions, VirtualizedItem

### Community 128 - "vercel.json"
Cohesion: 0.33
Nodes (5): buildCommand, framework, headers, outputDirectory, rewrites

### Community 129 - "Core Architecture Layers"
Cohesion: 0.40
Nodes (5): 1. Presentation Layer, 2. State Management Layer, 3. Data Access Layer, 4. Edge Layer, Core Architecture Layers

### Community 130 - "Quick Reference"
Cohesion: 0.40
Nodes (5): Adding a New Admin Page, Adding a New Page, Common File Locations, Find Any File, Quick Reference

### Community 131 - "Technology Stack"
Cohesion: 0.40
Nodes (5): Backend & Services, Build Tooling, Configuration Boundaries, Frontend, Technology Stack

### Community 132 - "LUXES Codebase Detailed Inventory"
Cohesion: 0.40
Nodes (4): 7. UI COMPONENTS, 9. TESTING, Component Organization, LUXES Codebase Detailed Inventory

### Community 133 - "10. DOCUMENTATION"
Cohesion: 0.40
Nodes (5): 10. DOCUMENTATION, Code Documentation, Examples & Assets, Generated Documentation, Operational Documentation (in `/docs`)

### Community 134 - "2. ALL API ROUTES & ENDPOINTS"
Cohesion: 0.40
Nodes (5): 2. ALL API ROUTES & ENDPOINTS, Frontend Routes (Pages), OG (Open Graph) API, Supabase Direct API Calls, Supabase Edge Functions (Backend API)

### Community 135 - "3. DATABASE MODELS & SCHEMA"
Cohesion: 0.40
Nodes (5): 3. DATABASE MODELS & SCHEMA, Core Tables, Database Functions (PL/pgSQL), Database Type, Row-Level Security (RLS) Policies

### Community 136 - "Architecture Principles"
Cohesion: 0.40
Nodes (5): Architecture Principles, Performance, Scalability, Security, System Architecture

### Community 137 - "domUtils.ts"
Cohesion: 0.70
Nodes (4): getFiniteClientCoordinate(), getFiniteDragCoordinate(), isFiniteNumber(), safeElementFromPoint()

### Community 138 - "ProductStructuredData.tsx"
Cohesion: 0.60
Nodes (3): generateProductSchema(), ProductStructuredData(), ProductStructuredDataProps

### Community 139 - "Authentication & Authorization"
Cohesion: 0.50
Nodes (4): 2FA, Auth Flow, Authentication & Authorization, Role Hierarchy

### Community 140 - "Pages Reference"
Cohesion: 0.50
Nodes (4): Admin Pages (all require admin role), Customer-Facing Pages, Employee Pages (wrapped in `<RouteGuard>` with EmployeeLayout), Pages Reference

### Community 141 - "Design System"
Cohesion: 0.50
Nodes (4): Design System, Rules, shadcn/ui, Theme: Cozy 2025

### Community 142 - "State Management"
Cohesion: 0.50
Nodes (4): Optimistic Updates, Realtime, Server State (TanStack Query), State Management

### Community 143 - "4. AUTHENTICATION & AUTHORIZATION"
Cohesion: 0.50
Nodes (4): 4. AUTHENTICATION & AUTHORIZATION, Authentication Methods, Authorization & Role-Based Access Control (RBAC), Session Management

### Community 144 - "6. CORE BUSINESS LOGIC"
Cohesion: 0.50
Nodes (4): 6. CORE BUSINESS LOGIC, Contexts (State Management), Hooks (Business Logic), Services & Utilities

### Community 145 - "SUMMARY"
Cohesion: 0.50
Nodes (4): Architecture Highlights, Key Statistics, Next Steps for Master Feature Inventory, SUMMARY

### Community 146 - "Order Management & Real-time Tracking"
Cohesion: 0.50
Nodes (4): Order Creation, Order Management & Real-time Tracking, Order Status Transitions (Admin), Real-time Order Tracking

### Community 147 - "Content & Communication"
Cohesion: 0.50
Nodes (4): Blog & Articles, Content & Communication, FAQ System, Job Postings

### Community 148 - "Troubleshooting"
Cohesion: 0.50
Nodes (4): Authentication Issues, Edge Functions Fail, Environment Variables Not Working, Troubleshooting

### Community 149 - "Security Implementation"
Cohesion: 0.50
Nodes (4): Backend Security, Data Security, Frontend Security, Security Implementation

### Community 150 - "Employee Features"
Cohesion: 0.50
Nodes (4): Customer Support Dashboard, Delivery Dashboard, Employee Features, Warehouse Dashboard

### Community 151 - "radio-group.tsx"
Cohesion: 0.50
Nodes (3): @radix-ui/react-radio-group, RadioGroup, RadioGroupItem

### Community 152 - "scroll-area.tsx"
Cohesion: 0.50
Nodes (3): @radix-ui/react-scroll-area, ScrollArea, ScrollBar

### Community 153 - "Deployment Guide"
Cohesion: 0.67
Nodes (3): Backend, Deployment Guide, Frontend

### Community 154 - "Environment Variables"
Cohesion: 0.67
Nodes (3): Backend, Environment Variables, Frontend

### Community 155 - "Monitoring & Analytics"
Cohesion: 0.67
Nodes (3): Google Analytics, Monitoring & Analytics, Sentry

### Community 156 - "Payment Processing"
Cohesion: 0.67
Nodes (3): Payment Flow, Payment Processing, Stripe Integration

## Knowledge Gaps
- **1302 isolated node(s):** `VercelRequest`, `VercelResponse`, `$schema`, `style`, `rsc` (+1297 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1454 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `AdminBlog.tsx`, `cn`, `package.json`, `App.tsx`, `lucide-react`, `utils.ts`, `ProductDetail.tsx`, `button.tsx`, `Navigation.tsx`, `useAuth`, `Index.tsx`, `Footer.tsx`, `badge.tsx`, `ReviewForm.tsx`, `Products.tsx`, `radio-group.tsx`, `validation/schemas.ts`, `scroll-area.tsx`, `lib/logger.ts`, `useStoreSettings`, `progress.tsx`, `ScrollToTop.tsx`, `usePagination.ts`, `useAdminOrderActions.ts`, `useGeolocation.ts`, `useCheckout.ts`, `TrackOrder.tsx`, `Auth.tsx`, `ProductRecommendations.tsx`, `queryClient.ts`, `SearchBar.tsx`, `navigation-menu.tsx`, `ProductFilters.tsx`, `ImageUploadManager.tsx`, `useCart.ts`, `loading.tsx`, `useAuthFlow.ts`, `carousel.tsx`, `ShippingAddress.tsx`, `AdminCommandPalette.tsx`, `main.tsx`, `lib/phone.ts`, `menubar.tsx`, `form.tsx`, `chart.tsx`, `useOrderNotifications.ts`, `sheet.tsx`, `CheckoutPage.tsx`, `CartContext.tsx`, `OptimizedImage.tsx`, `usePageTracking.ts`, `useVirtualization.ts`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Why does `@supabase/supabase-js` connect `@supabase/supabase-js` to `package.json`, `lucide-react`, `utils.ts`, `rateLimit.ts`, `useAuth`, `send-2fa-code/index.ts`, `lib/logger.ts`, `zod`, `templates.ts`, `createLogger`, `Auth.tsx`, `queryClient.ts`, `send-phone-otp/index.ts`, `admin-products/index.ts`, `useCart.ts`, `useAuthFlow.ts`, `getCorsHeaders`, `CartContext.tsx`, `newsletter-subscribe/index.ts`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Why does `lucide-react` connect `lucide-react` to `AdminBlog.tsx`, `cn`, `package.json`, `react`, `utils.ts`, `ProductDetail.tsx`, `button.tsx`, `Navigation.tsx`, `useAuth`, `Index.tsx`, `Footer.tsx`, `badge.tsx`, `ReviewForm.tsx`, `Products.tsx`, `radio-group.tsx`, `lib/logger.ts`, `useStoreSettings`, `TrackOrder.tsx`, `formatCurrency`, `Auth.tsx`, `ProductRecommendations.tsx`, `SearchBar.tsx`, `navigation-menu.tsx`, `ProductFilters.tsx`, `ImageUploadManager.tsx`, `carousel.tsx`, `ShippingAddress.tsx`, `AdminCommandPalette.tsx`, `main.tsx`, `lib/phone.ts`, `menubar.tsx`, `useOrderNotifications.ts`, `sheet.tsx`, `CheckoutPage.tsx`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **What connects `VercelRequest`, `VercelResponse`, `$schema` to the rest of the system?**
  _1302 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AdminBlog.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0758714969241285 - nodes in this community are weakly interconnected._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.04596491228070176 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.028169014084507043 - nodes in this community are weakly interconnected._