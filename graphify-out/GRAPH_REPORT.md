# Graph Report - luxees (2026-12-05)

## Corpus Check

- 576 files · ~295,641 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary

- 3011 nodes · 8328 edges · 166 communities (137 shown, 25 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness

- Built from commit: `cc452373`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- lucide-react
- Development & Deployment Guide
- cn
- utils.ts
- dependencies
- package.json
- RouteGuard.tsx
- AdminBlog.tsx
- CartContext.tsx
- @supabase/supabase-js
- lib/cart/types.ts
- ProductDetail.tsx
- order-confirmation.tsx
- useStoreSettings
- useAdminOrders.ts
- send-2fa-code/index.ts
- formatCurrency
- getCorsHeaders
- serverData.ts
- OrderSummary.tsx
- buildPageMetadata
- zod
- Products.tsx
- Google OAuth Setup — LUXEES
- react
- ImageUploadManager.tsx
- CSV Import/Export Guide for Luxee Admin
- SafeStorage
- reviews/validation.ts
- customers/mutations.ts
- types/index.ts
- reviews/mutations.ts
- templates.ts
- compilerOptions
- analytics.ts
- useEmployeeDashboard.ts
- AdminProducts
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
- prisma-integration.test.ts
- ProductFilters.tsx
- form.tsx
- useAdminProducts.ts
- OptimizedImage.tsx
- Auth.tsx
- useCart.ts
- ambient.d.ts
- dropdown-menu.tsx
- Troubleshooting
- components.json
- employees/page.tsx
- scripts
- prisma.ts
- app/orders/page.tsx
- docs/README.md
- PermissionGuard.tsx
- carousel.tsx
- providers.tsx
- ui/loading.tsx
- product/types.ts
- useAuthFlow.ts
- queryClient.ts
- AdminCommandPalette.tsx
- buildNoIndexMetadata
- metadata.ts
- useAdminDashboardStats.ts
- lib/phone.ts
- apiClient.ts
- Frontend
- store/index.ts
- chart.tsx
- card.tsx
- limiter.ts
- ActiveFilterTags.tsx
- User Roles
- Core Tables
- sidebar.tsx
- useOrderNotifications.ts
- useCheckout.ts
- imports
- compilerOptions
- Luxees Architecture
- Deployment (Vercel)
- returns/server.ts
- Supabase Edge Functions
- resizable.tsx
- admin/inventory/page.tsx
- admin/sale/page.tsx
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
- forgot-password/page.tsx
- cache/redis.ts
- order-confirmation/page.tsx
- ErrorBoundary.tsx
- order/types.ts
- user/types.ts
- app/returns/page.tsx
- search/page.tsx
- shipping/page.tsx
- unsubscribe/page.tsx
- Customer Features
- Admin Features
- orders/validation.ts
- entities/cart/types.ts
- authSecurity.ts
- wishlist/page.tsx
- careers/page.tsx
- supabase.ts
- Supported Methods
- redis.ts
- useVirtualization.ts
- Architecture Principles
- ProductBadge.tsx
- domUtils.ts
- ProductStructuredData.tsx
- vercel.json
- Troubleshooting
- Security Implementation
- Employee Features
- next
- next.config.mjs
- useAdminOrderActions.ts
- usePagination.ts
- AdminOrders
- BlogPostSchema.tsx
- useImagePreload.ts
- env.ts
- next-env.d.ts
- README.md
- StoreSettingsContext.tsx
- not-found.tsx
- validation/areas.ts
- z
- terms/page.tsx
- useAuth
- AGENTS.md
- job-applications/page.tsx
- redactSensitiveData

## God Nodes (most connected - your core abstractions)

1. `cn()` - 258 edges
2. `react` - 190 edges
3. `lucide-react` - 140 edges
4. `supabase` - 106 edges
5. `Button` - 99 edges
6. `sonner` - 86 edges
7. `formatCurrency()` - 79 edges
8. `useAuth()` - 61 edges
9. `Logger` - 60 edges
10. `Card` - 56 edges

## Surprising Connections (you probably didn't know these)

- `GET()` --calls--> `withCache()` [EXTRACTED]
  src/app/api/products/route.ts → lib/cache/redis.ts
- `GET()` --calls--> `withCache()` [EXTRACTED]
  src/app/api/products/[slug]/route.ts → lib/cache/redis.ts
- `GET()` --calls--> `withCache()` [EXTRACTED]
  src/app/api/storefront/route.ts → lib/cache/redis.ts
- `POST()` --calls--> `invalidateCacheKey()` [EXTRACTED]
  src/app/api/cache/invalidate/route.ts → lib/cache/redis.ts
- `POST()` --calls--> `invalidateCacheTags()` [EXTRACTED]
  src/app/api/cache/invalidate/route.ts → lib/cache/redis.ts

## Import Cycles

- None detected.

## Communities (166 total, 25 thin omitted)

### Community 0 - "lucide-react"

Cohesion: 0.05
Nodes (82): framer-motion, input-otp, lucide-react, sonner, Footer(), FooterColumn, FooterLink, FooterProps (+74 more)

### Community 1 - "Development & Deployment Guide"

Cohesion: 0.09
Nodes (22): Available Scripts, Database, Development & Deployment Guide, Environment Variables, Google Analytics, Key Tables, Local Development, Logs (+14 more)

### Community 2 - "cn"

Cohesion: 0.05
Nodes (58): @radix-ui/react-context-menu, @radix-ui/react-dialog, @radix-ui/react-menubar, @radix-ui/react-radio-group, @radix-ui/react-scroll-area, vaul, SidebarBody, ProductGrid() (+50 more)

### Community 3 - "utils.ts"

Cohesion: 0.12
Nodes (39): date-fns, react-day-picker, @tanstack/react-query, AdminLayout(), AdminLayoutProps, NavGroup, NavItem, SidebarContentProps (+31 more)

### Community 4 - "dependencies"

Cohesion: 0.03
Nodes (73): dependencies, @casl/ability, @casl/react, class-variance-authority, clsx, cmdk, date-fns, dompurify (+65 more)

### Community 5 - "package.json"

Cohesion: 0.03
Nodes (58): name, overrides, serialize-javascript, private, type, version, baseline-browser-mapping, clsx (+50 more)

### Community 6 - "RouteGuard.tsx"

Cohesion: 0.05
Nodes (20): UserRole, ADMIN_ONBOARDING_PATH, gateLoadingMessages, RouteGuard(), RouteGuardProps, gateBlocks(), AdminAbandonedCarts(), AdminAccountSettings() (+12 more)

### Community 7 - "AdminBlog.tsx"

Cohesion: 0.10
Nodes (53): blogPostFormSchema, BlogPostFormValues, BlogPostRow, RichTextEditorProps, StatusFilter, Category, DiscountCode, Stats (+45 more)

### Community 8 - "CartContext.tsx"

Cohesion: 0.12
Nodes (21): MobileBottomNav, NavItem, CartContext, CartContextType, CartItem, CartProvider(), clearGuestCart(), getGuestCart() (+13 more)

### Community 9 - "@supabase/supabase-js"

Cohesion: 0.08
Nodes (28): @supabase/supabase-js, log, log, RateLimitRequest, RateLimitResponse, log, RateLimitRequestSchema, log (+20 more)

### Community 10 - "lib/cart/types.ts"

Cohesion: 0.09
Nodes (36): addCartItem(), addCurrentUserCartItem(), clearCart(), clearCurrentUserCart(), removeCartItem(), removeCurrentUserCartItem(), requireUser(), updateCartItem() (+28 more)

### Community 11 - "ProductDetail.tsx"

Cohesion: 0.06
Nodes (36): @radix-ui/react-visually-hidden, StockIndicator(), StockIndicatorProps, ReviewForm(), Review, ReviewsList(), ReviewsListProps, StickyAddToCart() (+28 more)

### Community 12 - "order-confirmation.tsx"

Cohesion: 0.05
Nodes (40): addressBox, addressText, codNotice, codText, container, content, deliveryBox, deliveryText (+32 more)

### Community 13 - "useStoreSettings"

Cohesion: 0.15
Nodes (15): useStoreSettings(), PaymentSettings(), StoreSettings(), AboutUs(), Careers(), Contact(), Index(), NewsletterPopup() (+7 more)

### Community 14 - "useAdminOrders.ts"

Cohesion: 0.14
Nodes (18): AdminOrder, AdminOrdersFilters, AdminOrdersResult, buildOrdersQuery(), buildSearchFilter(), fetchAdminOrdersPage(), fetchAllAdminOrders(), ORDERS_PER_PAGE (+10 more)

### Community 15 - "send-2fa-code/index.ts"

Cohesion: 0.06
Nodes (21): AuthGateValue, logger, SupabaseEnv, logger, SendCodeSchema, SupabaseEnv, logger, SendVerificationSchema (+13 more)

### Community 16 - "formatCurrency"

Cohesion: 0.08
Nodes (16): DesktopSearchBar(), MobileSearchOverlay(), popularCategories, sanitizeSearchQuery(), SearchBar(), SearchBarProps, SearchSuggestion, trendingSearches (+8 more)

### Community 17 - "getCorsHeaders"

Cohesion: 0.10
Nodes (30): handler(), handler(), log, RecommendationRequest, getCorsHeaders(), isAllowedOrigin(), addRateLimitHeaders(), checkCombinedRateLimit() (+22 more)

### Community 18 - "serverData.ts"

Cohesion: 0.17
Nodes (16): BlogPostDTO, getBlogPostBySlugPrisma(), getBlogPostBySlugServer(), listPublishedBlogPostsPrisma(), listPublishedBlogPostsServer(), getReviewSummaryServer(), createServerQueryClient(), getBlogPostsSSR() (+8 more)

### Community 19 - "OrderSummary.tsx"

Cohesion: 0.22
Nodes (11): getEffectivePrice(), getEffectiveUnitPrice(), isSaleActive(), SaleCandidate, VariantCandidate, AppliedDiscount, CartItem, OrderSummary() (+3 more)

### Community 20 - "buildPageMetadata"

Cohesion: 0.14
Nodes (20): buildBreadcrumbJsonLd(), buildPageMetadata(), resolveAbsoluteUrl(), getBlogPostBySlugSSR(), getCategoriesSSR(), generateMetadata(), revalidate, RoutePage() (+12 more)

### Community 21 - "zod"

Cohesion: 0.08
Nodes (30): zod, CheckoutItemSchema, CheckoutRequest, CheckoutRequestSchema, findAuthUserIdByEmail(), getEffectivePrice(), GuestShippingSchema, handler() (+22 more)

### Community 22 - "Products.tsx"

Cohesion: 0.15
Nodes (15): CartSkeleton(), ProductDetailSkeleton(), ProductGridSkeleton(), getColumns(), Product, SmartProductGrid, SmartProductGridProps, StandardProductGrid (+7 more)

### Community 23 - "Google OAuth Setup — LUXEES"

Cohesion: 0.06
Nodes (31): 1) Google Cloud, 2) Supabase Provider, 3) Supabase URL Configuration, 4) Frontend Environment, 5) Smoke Test, 6) If It Fails, Auth Quickstart (Google + Supabase), Security (+23 more)

### Community 24 - "react"

Cohesion: 0.10
Nodes (41): react, DeliveryAssignmentDialog(), DeliveryAssignmentDialogProps, DeliveryUser, DiscountCodeData, DiscountCodeDialog(), DiscountCodeDialogProps, discountCodeSchema (+33 more)

### Community 25 - "ImageUploadManager.tsx"

Cohesion: 0.09
Nodes (27): ImageUploadManager(), ImageUploadManagerProps, isFiniteNumber(), UploadedImage, AdminBlog(), generateSlug(), buildCloudinaryUrl(), buildTransformString() (+19 more)

### Community 26 - "CSV Import/Export Guide for Luxee Admin"

Cohesion: 0.06
Nodes (30): Batch Processing, Best Practices, Bulk Operations, Category, CSV Format Rules, CSV Import/Export Guide for Luxee Admin, Export Format, Export Products (+22 more)

### Community 28 - "reviews/validation.ts"

Cohesion: 0.18
Nodes (10): ModerationInput, ReviewRating, UpdateReviewInput, createReviewSchema, moderationSchema, productId, rating, reviewId (+2 more)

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

Cohesion: 0.20
Nodes (18): useCheckout(), AnalyticsProduct, gtag(), ProductLike, trackAddPaymentInfo(), trackAddShippingInfo(), trackBeginCheckout(), trackNewsletterSignup() (+10 more)

### Community 35 - "useEmployeeDashboard.ts"

Cohesion: 0.25
Nodes (5): DashboardData, LowStockProduct, RecentOrder, useEmployeeDashboard(), EmployeeDashboard()

### Community 36 - "AdminProducts"

Cohesion: 0.22
Nodes (8): useAdminProducts(), useDeleteProduct(), useProductRealtime(), AdminProducts(), CSVProduct, importProducts(), parseCSV(), splitCSVLine()

### Community 37 - "reviews/types.ts"

Cohesion: 0.16
Nodes (16): getProductReviewsServer(), mapPrismaReview(), CreateReviewInput, EMPTY_REVIEW_SUMMARY, Review, ReviewFilters, ReviewInsert, ReviewListOptions (+8 more)

### Community 38 - "validation/schemas.ts"

Cohesion: 0.08
Nodes (24): AddressInput, AdminSignInInput, adminSignInSchema, CartItemInput, ContactFormInput, contactFormSchema, DiscountCodeInput, discountCodeSchema (+16 more)

### Community 39 - "order-delivered.tsx"

Cohesion: 0.08
Nodes (23): brandName, button, buttonContainer, container, content, deliveryBox, deliveryText, deliveryTitle (+15 more)

### Community 40 - "ProductRecommendations.tsx"

Cohesion: 0.14
Nodes (18): DEFAULT_TITLES, ProductRecommendations(), ProductRecommendationsProps, RecommendationType, TYPE_ICONS, SectionHeader(), SectionHeaderProps, getProductClickCounts() (+10 more)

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

Cohesion: 0.10
Nodes (21): devDependencies, baseline-browser-mapping, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, postcss (+13 more)

### Community 45 - "supabase/types.ts"

Cohesion: 0.10
Nodes (18): Product, ProductFiltersState, CompositeTypes, Constants, Database, DatabaseWithoutInternals, DefaultSchema, Enums (+10 more)

### Community 46 - "inventory/queries.ts"

Cohesion: 0.18
Nodes (15): calculateAvailability(), checkProductAvailability(), checkVariantAvailability(), getProductAvailability(), getProductInventory(), getProductInventoryStatus(), getVariantAvailability(), getVariantInventory() (+7 more)

### Community 47 - "manifest.json"

Cohesion: 0.09
Nodes (21): background_color, categories, description, dir, display, handle_links, icons, id (+13 more)

### Community 48 - "CheckoutPage.tsx"

Cohesion: 0.15
Nodes (11): metadata, CheckoutProgress(), CheckoutProgressProps, CheckoutStep, DeliveryMethod(), DeliveryMethodProps, ShippingMethod, PaymentMethod() (+3 more)

### Community 49 - "send-phone-otp/index.ts"

Cohesion: 0.16
Nodes (11): AppError, createErrorResponse(), createRateLimitError(), createValidationError(), logger, SAFE_ERROR_MESSAGES, SafeErrorCode, withErrorHandling() (+3 more)

### Community 50 - "AuthContext.tsx"

Cohesion: 0.16
Nodes (15): AuthContext, AuthContextType, AuthProvider(), AuthState, STAFF_ROLES, VALID_ROLES, useAuth(), UseAuthReturn (+7 more)

### Community 51 - "admin-products/index.ts"

Cohesion: 0.21
Nodes (19): destroyCloudinaryAssets(), extractCloudinaryPublicIdsFromImages(), fail(), ForbiddenError, handleCreateProduct(), handleDeleteProduct(), handler(), handleUpdateProduct() (+11 more)

### Community 52 - "prisma-integration.test.ts"

Cohesion: 0.10
Nodes (29): getFeaturedProducts(), getNewArrivalProducts(), getProductByIdPrisma(), getProductByIdServer(), getProductBySlugOrIdServer(), getProductBySlugPrisma(), getProductBySlugServer(), listProductsPrisma() (+21 more)

### Community 53 - "ProductFilters.tsx"

Cohesion: 0.15
Nodes (14): @radix-ui/react-accordion, @radix-ui/react-slider, use-debounce, metadata, ProductFiltersProps, AvailabilityOption, PRODUCT_SIZES, SortOption (+6 more)

### Community 54 - "form.tsx"

Cohesion: 0.23
Nodes (11): @radix-ui/react-label, @radix-ui/react-slot, FormControl, FormDescription, FormFieldContext, FormFieldContextValue, FormItemContext, FormItemContextValue (+3 more)

### Community 55 - "useAdminProducts.ts"

Cohesion: 0.15
Nodes (11): ProductDialog(), slugify(), toDatetimeLocal(), IMAGES_KEY(), PRODUCTS_KEY, useCreateProduct(), useSetMainImage(), useUpdateProduct() (+3 more)

### Community 56 - "OptimizedImage.tsx"

Cohesion: 0.36
Nodes (8): isImagePreloaded(), getProductCardUrl(), getProductImageUrl(), generateBlurPlaceholder(), OptimizedImage, OptimizedImageProps, ProgressiveImage, ProgressiveImageProps

### Community 57 - "Auth.tsx"

Cohesion: 0.16
Nodes (12): Login2FAView(), maskPhone(), PhoneOtpModal(), useCarrierDetect(), usePhoneOtp(), UsePhoneOtpOptions, UsePhoneOtpReturn, isOAuthCallbackUrl() (+4 more)

### Community 58 - "useCart.ts"

Cohesion: 0.33
Nodes (8): CartItem, clearGuestCart(), getGuestCart(), GuestCartItem, saveGuestCart(), useCart(), cartItemSchema, validateInput()

### Community 59 - "ambient.d.ts"

Cohesion: 0.11
Nodes (9): Resend, std/http/server.ts, Stripe, StripeCharge, StripeCheckoutSession, StripeDispute, StripeEvent, StripePaymentIntent (+1 more)

### Community 60 - "dropdown-menu.tsx"

Cohesion: 0.25
Nodes (7): @radix-ui/react-dropdown-menu, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuRadioItem, DropdownMenuShortcut(), DropdownMenuSubContent, DropdownMenuSubTrigger

### Community 61 - "Troubleshooting"

Cohesion: 0.40
Nodes (5): Dev Server Not Showing in Preview, Supabase Not Loading Data, Tailwind Classes Not Applying, Troubleshooting, TypeScript Errors After Editing

### Community 62 - "components.json"

Cohesion: 0.12
Nodes (15): aliases, components, hooks, lib, ui, utils, rsc, $schema (+7 more)

### Community 63 - "employees/page.tsx"

Cohesion: 0.40
Nodes (3): AdminEmployees(), getNoteTypeBadge(), getRoleBadgeClasses()

### Community 64 - "scripts"

Cohesion: 0.08
Nodes (24): scripts, build, dev, env:pull, env:pull:preview, env:pull:production, env:sync, format (+16 more)

### Community 65 - "prisma.ts"

Cohesion: 0.13
Nodes (28): checkPrismaHealth(), createPoolClient(), getConnectionString(), getMetricsStore(), getPrisma(), getPrismaMetrics(), getReadPrisma(), getShardPrisma() (+20 more)

### Community 66 - "app/orders/page.tsx"

Cohesion: 0.40
Nodes (3): metadata, useOrderTracking(), OrderHistory()

### Community 67 - "docs/README.md"

Cohesion: 0.07
Nodes (26): API & Edge Functions, Backend, Backend, Conclusion, Deployment Guide, Development Workflow, Email System, Environment Variables (+18 more)

### Community 68 - "PermissionGuard.tsx"

Cohesion: 0.25
Nodes (11): @casl/ability, @casl/react, AbilityProvider(), AbilityProviderProps, PermissionGuard(), PermissionGuardProps, useAbility(), Actions (+3 more)

### Community 69 - "carousel.tsx"

Cohesion: 0.17
Nodes (14): embla-carousel-react, Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext (+6 more)

### Community 70 - "providers.tsx"

Cohesion: 0.13
Nodes (15): ScrollToTop(), Providers(), RouteObservers(), Theme, ThemeContext, ThemeContextType, ThemeProvider(), GtagFunction (+7 more)

### Community 71 - "ui/loading.tsx"

Cohesion: 0.16
Nodes (14): ButtonLoader, CardSkeleton, ContentBlockSkeleton, ImageSkeleton, InlineLoader, PageLoader, ProductCardSkeleton, ProductGridSkeleton (+6 more)

### Community 72 - "product/types.ts"

Cohesion: 0.20
Nodes (11): Product, ProductFull, ProductImage, ProductView, ProductWithImages, ProductWithVariants, Review, ProductImageRow (+3 more)

### Community 73 - "useAuthFlow.ts"

Cohesion: 0.31
Nodes (10): AuthFlowStep, clearTransientOAuthParams(), readOAuthErrorFromHash(), useAuthFlow(), getDeviceScopedIdentifier(), sanitizeRedirectPath(), waitForOAuthSession(), trackLogin() (+2 more)

### Community 74 - "queryClient.ts"

Cohesion: 0.19
Nodes (7): AppError, getErrorMessage(), NetworkError, NotFoundError, UnauthorizedError, ValidationError, queryClient

### Community 75 - "AdminCommandPalette.tsx"

Cohesion: 0.22
Nodes (12): cmdk, AdminCommandPalette(), Command, CommandDialog(), CommandDialogProps, CommandEmpty, CommandGroup, CommandInput (+4 more)

### Community 76 - "buildNoIndexMetadata"

Cohesion: 0.11
Nodes (12): buildNoIndexMetadata(), buildProductJsonLd(), getProductDetailsSSR(), metadata, metadata, metadata, metadata, generateMetadata() (+4 more)

### Community 77 - "metadata.ts"

Cohesion: 0.21
Nodes (15): buildOrganizationJsonLd(), DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, getSiteUrl(), INDEX_ROBOTS, NOINDEX_ROBOTS, SITE_NAME, SITE_TAGLINE (+7 more)

### Community 78 - "useAdminDashboardStats.ts"

Cohesion: 0.18
Nodes (6): DashboardData, DashboardStats, LowStockProduct, RecentOrder, useAdminDashboardStats(), AdminDashboard()

### Community 79 - "lib/phone.ts"

Cohesion: 0.23
Nodes (10): CARRIER_STYLES, CarrierBadge(), CarrierBadgeProps, UseCarrierDetectReturn, getOperatorFromNumber(), normalizePhoneNumber(), Operator, OPERATOR_MAPPING (+2 more)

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

### Community 84 - "card.tsx"

Cohesion: 0.06
Nodes (47): RealtimeIndicator(), RealtimeIndicatorProps, NotificationPrefs, PreferenceItemProps, OrderTrackingBadge(), OrderTrackingBadgeProps, ShippingSettings(), OrderRow (+39 more)

### Community 85 - "limiter.ts"

Cohesion: 0.13
Nodes (28): buildRateLimitHeaders(), checkApiRateLimit(), checkMemoryRateLimit(), checkRateLimit(), getClientIp(), getMemoryBuckets(), globalForLimiter, isRedisCircuitOpen() (+20 more)

### Community 86 - "ActiveFilterTags.tsx"

Cohesion: 0.50
Nodes (4): ActiveFilterTags(), ActiveFilterTagsProps, ProductFilters, toTitleCase()

### Community 87 - "User Roles"

Cohesion: 0.18
Nodes (11): Administrator, Authorization System, CASL Authorization, Customer, Customer Support, Delivery Employee, Operations Manager, Product Manager (+3 more)

### Community 88 - "Core Tables"

Cohesion: 0.18
Nodes (11): audit_logs, categories, Core Tables, Database Architecture, employees, order_items, orders, permissions (+3 more)

### Community 89 - "sidebar.tsx"

Cohesion: 0.08
Nodes (29): @radix-ui/react-tooltip, useIsMobile(), Sidebar, SidebarContent, SidebarContext, SidebarFooter, SidebarGroup, SidebarGroupAction (+21 more)

### Community 90 - "useOrderNotifications.ts"

Cohesion: 0.29
Nodes (10): NotificationPreferences(), NotificationPermissionBanner(), NotificationProvider(), NotificationOrderRow, requestNotificationPermission(), showBrowserNotification(), showToastNotification(), STATUS_MESSAGES (+2 more)

### Community 91 - "useCheckout.ts"

Cohesion: 0.10
Nodes (31): react-hook-form, ContactInformation(), ContactInformationProps, SavedAddressSelector(), SavedAddressSelectorProps, ShippingAddress(), ShippingAddressProps, CustomerAddress (+23 more)

### Community 92 - "imports"

Cohesion: 0.18
Nodes (10): compilerOptions, lib, strict, imports, resend, std/, stripe, @supabase/supabase-js (+2 more)

### Community 93 - "compilerOptions"

Cohesion: 0.18
Nodes (10): compilerOptions, allowImportingTsExtensions, ignoreDeprecations, lib, module, moduleResolution, noEmit, strict (+2 more)

### Community 94 - "Luxees Architecture"

Cohesion: 0.25
Nodes (7): Auth flow, Backend boundaries, Local checks, Luxees Architecture, Request and state flow, Source layout, Technology

### Community 95 - "Deployment (Vercel)"

Cohesion: 0.50
Nodes (4): Deploying, Deployment (Vercel), Environment Variables on Vercel, vercel.json

### Community 96 - "returns/server.ts"

Cohesion: 0.19
Nodes (13): findReturnOrder(), readError(), ReturnInputPayload, ReturnRequestResult, submitReturnRequest(), findOrderForCredentials(), findReturnOrderByCredentials(), ReturnOrder (+5 more)

### Community 97 - "Supabase Edge Functions"

Cohesion: 0.50
Nodes (4): Deploying Edge Functions, Key Functions, Local Development with Functions, Supabase Edge Functions

### Community 98 - "resizable.tsx"

Cohesion: 0.50
Nodes (3): react-resizable-panels, ResizableHandle(), ResizablePanelGroup()

### Community 101 - "OrderChat.tsx"

Cohesion: 0.11
Nodes (30): getOrderMessages(), markOrderMessageRead(), markOrderMessagesRead(), readError(), sendOrderMessage(), assertOrderAccess(), getOrderMessages(), mapMessage() (+22 more)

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

Cohesion: 0.07
Nodes (41): cancelOrder(), cancelOrderInTransaction(), InventoryTransactionError, OrderStockResult, ReservationResult, shipOrder(), shipOrderInTransaction(), TxClient (+33 more)

### Community 106 - "securityHeaders.ts"

Cohesion: 0.22
Nodes (3): CONTENT_SECURITY_POLICY, SECURITY_CONFIG, SECURITY_HEADERS

### Community 107 - "form.ts"

Cohesion: 0.22
Nodes (8): CheckoutFormData, ContactFormData, DiscountFormData, LoginFormData, ProductFormData, ProfileFormData, ReviewFormData, SignupFormData

### Community 108 - "Index.tsx"

Cohesion: 0.15
Nodes (8): AccessibilityNav(), DBProduct, AdvertisementPopup(), badges, HomeTrustBadges(), SectionLoader(), ViewportLazy(), ViewportLazyProps

### Community 109 - "newsletter-subscribe/index.ts"

Cohesion: 0.22
Nodes (5): corsHeaders, log, RateLimitRecord, RateLimitResult, subscribeSchema

### Community 111 - "_shared/sentry.ts"

Cohesion: 0.36
Nodes (8): captureException(), captureMessage(), log, parseStackTrace(), sanitizeExtra(), sendToSentry(), SENTRY_DSN, SentryEvent

### Community 113 - "product.ts"

Cohesion: 0.39
Nodes (7): buildHtml(), escapeHtml(), fetchSupabase(), getImageOptimizedUrl(), handler(), VercelRequest, VercelResponse

### Community 115 - "cache/redis.ts"

Cohesion: 0.22
Nodes (21): CacheOptions, CacheStats, clearL1Cache(), deleteL1Key(), getCacheStats(), getInFlightStore(), getL1(), getL1Store() (+13 more)

### Community 117 - "ErrorBoundary.tsx"

Cohesion: 0.14
Nodes (6): @sentry/react, ErrorBoundary, isChunkLoadError(), Props, SentryErrorBoundary, State

### Community 118 - "order/types.ts"

Cohesion: 0.29
Nodes (7): Order, OrderItem, OrderStatus, OrderWithItems, ReturnItem, ReturnRequest, ReturnStatus

### Community 119 - "user/types.ts"

Cohesion: 0.25
Nodes (7): CustomerAddress, Notification, NotificationPreferences, Profile, User2FACode, User2FASettings, UserRole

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

### Community 128 - "authSecurity.ts"

Cohesion: 0.31
Nodes (7): AUTH_PATHS, getFunctionAuthHeaders(), getFunctionAuthHeadersFromClient(), PENDING_OAUTH_REDIRECT_KEY, EdgeFunctionResult, invokeEdgeFunction(), InvokeOptions

### Community 134 - "Supported Methods"

Cohesion: 0.33
Nodes (6): Authentication Flow, Authentication System, Email Authentication, Google OAuth, Supported Methods, Two Factor Authentication

### Community 135 - "redis.ts"

Cohesion: 0.47
Nodes (5): @upstash/redis, getRedis(), invalidateCache(), log, withCache()

### Community 137 - "useVirtualization.ts"

Cohesion: 0.33
Nodes (3): GridVirtualizationOptions, VirtualizationOptions, VirtualizedItem

### Community 145 - "Architecture Principles"

Cohesion: 0.40
Nodes (5): Architecture Principles, Performance, Scalability, Security, System Architecture

### Community 148 - "domUtils.ts"

Cohesion: 0.70
Nodes (4): getFiniteClientCoordinate(), getFiniteDragCoordinate(), isFiniteNumber(), safeElementFromPoint()

### Community 149 - "ProductStructuredData.tsx"

Cohesion: 0.60
Nodes (3): generateProductSchema(), ProductStructuredData(), ProductStructuredDataProps

### Community 150 - "vercel.json"

Cohesion: 0.40
Nodes (4): buildCommand, framework, headers, outputDirectory

### Community 160 - "Troubleshooting"

Cohesion: 0.50
Nodes (4): Authentication Issues, Edge Functions Fail, Environment Variables Not Working, Troubleshooting

### Community 161 - "Security Implementation"

Cohesion: 0.50
Nodes (4): Backend Security, Data Security, Frontend Security, Security Implementation

### Community 162 - "Employee Features"

Cohesion: 0.50
Nodes (4): Customer Support Dashboard, Delivery Dashboard, Employee Features, Warehouse Dashboard

### Community 164 - "next"

Cohesion: 0.08
Nodes (11): next, metadata, metadata, metadata, metadata, metadata, metadata, metadata (+3 more)

### Community 171 - "useAdminOrderActions.ts"

Cohesion: 0.25
Nodes (6): BulkTransitionResult, EMAILABLE_STATUSES, TransitionResult, Order, OrderItem, OrderEmailResult

### Community 173 - "AdminOrders"

Cohesion: 0.15
Nodes (15): OrderDetailsDialog(), sendTransitionEmails(), useAdminOrderActions(), useAdminOrderTracking(), canTransitionOrder(), getAllowedOrderTransitions(), isOrderStatus(), ORDER_STATUSES (+7 more)

### Community 175 - "useImagePreload.ts"

Cohesion: 0.33
Nodes (9): failedImages, pendingQueue, preloadedImages, preloadImage(), preloadImages(), processQueue(), queueImagePreload(), useIntersectionPreload() (+1 more)

### Community 176 - "env.ts"

Cohesion: 0.31
Nodes (7): assertServerEnv(), DATABASE_ENV, EnvIssue, isSet(), REQUIRED_SERVER_ENV, validateServerEnv(), register()

### Community 178 - "README.md"

Cohesion: 0.40
Nodes (3): Luxees, Quick start, Useful commands

### Community 180 - "StoreSettingsContext.tsx"

Cohesion: 0.22
Nodes (8): defaultSettings, StoreSettingRow, StoreSettings, StoreSettingsContext, StoreSettingsContextType, StoreSettingsProvider(), generateOrganizationSchema(), OrganizationSchema()

### Community 183 - "validation/areas.ts"

Cohesion: 0.22
Nodes (8): DeliveryZone, DeliveryZoneSchema, GeoCoordinatesSchema, KarachiAreas, KarachiAreasSchema, KarachiBoundsSchema, parsed, validatedAreas

### Community 189 - "useAuth"

Cohesion: 0.12
Nodes (12): metadata, ALLOWED_ROLES, EmployeeLayout(), metadata, useAuth(), cleanSocial(), StoreOnboardingWizard(), EmployeeNavigation() (+4 more)

## Knowledge Gaps

- **1154 isolated node(s):** `VercelRequest`, `VercelResponse`, `$schema`, `style`, `rsc` (+1149 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1369 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `lucide-react`, `cn`, `utils.ts`, `package.json`, `RouteGuard.tsx`, `AdminBlog.tsx`, `CartContext.tsx`, `useVirtualization.ts`, `ProductDetail.tsx`, `useStoreSettings`, `formatCurrency`, `ProductBadge.tsx`, `Products.tsx`, `ImageUploadManager.tsx`, `useEmployeeDashboard.ts`, `ProductRecommendations.tsx`, `useAdminOrderActions.ts`, `usePagination.ts`, `supabase/types.ts`, `useImagePreload.ts`, `CheckoutPage.tsx`, `AuthContext.tsx`, `StoreSettingsContext.tsx`, `ProductFilters.tsx`, `form.tsx`, `OptimizedImage.tsx`, `Auth.tsx`, `useCart.ts`, `dropdown-menu.tsx`, `useAuth`, `PermissionGuard.tsx`, `carousel.tsx`, `providers.tsx`, `ui/loading.tsx`, `useAuthFlow.ts`, `AdminCommandPalette.tsx`, `buildNoIndexMetadata`, `metadata.ts`, `lib/phone.ts`, `chart.tsx`, `card.tsx`, `sidebar.tsx`, `useOrderNotifications.ts`, `useCheckout.ts`, `returns/server.ts`, `OrderChat.tsx`, `navigation-menu.tsx`, `class-variance-authority`, `Index.tsx`, `ErrorBoundary.tsx`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Why does `@supabase/supabase-js` connect `@supabase/supabase-js` to `authSecurity.ts`, `lucide-react`, `templates.ts`, `utils.ts`, `supabase.ts`, `package.json`, `CartContext.tsx`, `useAuthFlow.ts`, `send-order-confirmation/index.ts`, `newsletter-subscribe/index.ts`, `send-2fa-code/index.ts`, `stripe-webhook/index.ts`, `getCorsHeaders`, `AuthContext.tsx`, `admin-products/index.ts`, `send-phone-otp/index.ts`, `zod`, `useCart.ts`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Why does `zod` connect `zod` to `lucide-react`, `templates.ts`, `package.json`, `validation/schemas.ts`, `AdminBlog.tsx`, `@supabase/supabase-js`, `send-order-confirmation/index.ts`, `newsletter-subscribe/index.ts`, `send-2fa-code/index.ts`, `getCorsHeaders`, `admin-products/index.ts`, `validation/areas.ts`, `react`, `useCheckout.ts`, `reviews/validation.ts`, `customers/mutations.ts`, `orders/validation.ts`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **What connects `VercelRequest`, `VercelResponse`, `$schema` to the rest of the system?**
  _1154 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.05025693730729702 - nodes in this community are weakly interconnected._
- **Should `Development & Deployment Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.04801864801864802 - nodes in this community are weakly interconnected._
