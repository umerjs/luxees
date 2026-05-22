You are a senior software architect and React/TypeScript refactoring expert.

Refactor the Luxees e-commerce platform into a scalable, enterprise-grade architecture focused on:

- DRY principles
- Component deduplication
- Feature-based structure
- Shared reusable systems
- Centralized business logic
- Maintainability and scalability

Goals:

1. Remove duplicate components and logic
2. Consolidate related features into unified systems
3. Extract business logic into reusable hooks/services
4. Standardize component patterns
5. Improve folder organization
6. Centralize API, validation, auth, and error handling
7. Reduce complexity and improve developer experience
8. Maintain full TypeScript support

Core Refactors:

## Component Consolidation

Unify duplicate components into configurable variants:

- ProductCard
  - Merge:
    - ProductCard.tsx
    - MemoizedProductCard.tsx
    - DbProductCard.tsx

- ProductGrid
  - Merge:
    - ProductGrid.tsx
    - VirtualizedProductGrid.tsx

- ProductRecommendations
  - Merge:
    - RelatedProducts
    - TrendingProducts
    - FrequentlyBoughtTogether
    - NewArrivals
    - SmartRelatedProducts

- Admin dialogs
  - Create reusable AdminDialog base component

- Shared form system
  - BaseForm
  - FormField
  - Shared validation

- Shared loading/error/empty states
  - Unified feedback system

## Architecture Rules

Use feature-based architecture:

```txt
src/
├── components/shared
├── features
├── admin
├── employee
├── marketing
├── hooks
├── lib
├── types
└── ui
```

Rules:

- Shared UI goes in `components/shared`
- Business/domain logic belongs in hooks/services
- Feature-specific UI stays inside feature folders
- Avoid duplicated variants across the app
- Prefer composition over inheritance
- Prefer reusable configuration-driven systems

## Required Systems

### Shared Systems

- Unified API client
- Centralized error handling
- Shared validation schemas
- Shared utility library
- Shared auth system
- Shared RBAC/permissions
- Shared query hooks
- Shared image optimization system

### Data Layer

- Centralize API calls
- Use React Query patterns
- Create reusable query/mutation hooks
- Remove duplicated fetching logic

### Error Handling

Create:

- AppError system
- ValidationError
- UnauthorizedError
- ErrorBoundary
- Centralized logger

### Auth & Security

Centralize:

- useAuth
- route protection
- role-based access
- permission guards

## Deliverables

Provide:

1. Refactored architecture
2. Updated folder structure
3. Consolidated component strategy
4. Shared systems implementation
5. Refactored examples
6. Migration plan
7. Performance improvements
8. Dead-code removal opportunities
9. Import cleanup strategy

## Important Constraints

- Keep backward compatibility where possible
- Avoid unnecessary abstractions
- Prioritize maintainability over cleverness
- Optimize for long-term scalability
- Keep components small and composable
- Ensure responsive and accessible UI patterns

Tech Stack:

- React
- TypeScript
- Vite
- React Query
- Tailwind/shadcn
- Supabase

Current codebase:

# File Tree: luxees

**Generated:** May 22, 2026
**Root Path:** `c:\Users\User\Documents\Github\luxees`

```
├── .env.local
├── .github/
│   └── workflows/
├── .gitignore
├── .npmrc
├── .replit
├── .vercel/
├── .vscode/
│   └── settings.json
├── api/
│   └── og/
│       └── product.ts
├── components.json
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── public/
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
├── src/
│   ├── App.css
│   ├── App.tsx
│   ├── assets/
│   │   ├── hero-banner.jpg
│   │   └── product-1.jpg, product-2.jpg, product-3.jpg
│   ├── components/
│   │   ├── admin/
│   │   │   ├── settings/
│   │   │   │   ├── PaymentSettings.tsx
│   │   │   │   ├── ShippingSettings.tsx
│   │   │   │   └── StoreSettings.tsx
│   │   │   ├── AdminCommandPalette.tsx
│   │   │   ├── BulkEmailTool.tsx
│   │   │   ├── DeliveryAssignmentDialog.tsx
│   │   │   ├── DiscountCodeDialog.tsx
│   │   │   ├── ImageUploader.tsx
│   │   │   ├── ImageUploadManager.tsx
│   │   │   ├── OrderDetailsDialog.tsx
│   │   │   ├── PermissionGuard.tsx
│   │   │   ├── ProductDialog.tsx
│   │   │   ├── ProtectedAdminRoute.tsx
│   │   │   ├── ProtectedRoleRoute.tsx
│   │   │   └── TableSkeleton.tsx
│   │   ├── auth/
│   │   │   └── Login2FAView.tsx
│   │   ├── chat/
│   │   │   └── OrderChat.tsx
│   │   ├── checkout/
│   │   │   ├── ContactInformation.tsx
│   │   │   ├── DeliveryMethod.tsx
│   │   │   ├── OrderSummary.tsx
│   │   │   ├── PaymentMethod.tsx
│   │   │   ├── SavedAddressSelector.tsx
│   │   │   └── ShippingAddress.tsx
│   │   ├── employee/
│   │   │   └── EmployeeNavigation.tsx
│   │   ├── ui/                          # 40+ shadcn/ui primitives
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
│   │   ├── AuthGateRoute.tsx
│   │   ├── BestDeals.tsx
│   │   ├── BlogPostSchema.tsx
│   │   ├── Breadcrumbs.tsx
│   │   ├── CartBadge.tsx
│   │   ├── DbProductCard.tsx
│   │   ├── EmailTwoFactorSetup.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── Footer.tsx
│   │   ├── FrequentlyBoughtTogether.tsx
│   │   ├── HomeTrustBadges.tsx
│   │   ├── JobApplicationDialog.tsx
│   │   ├── LazyLoad.tsx
│   │   ├── MemoizedProductCard.tsx
│   │   ├── MobileBottomNav.tsx
│   │   ├── Navigation.tsx
│   │   ├── NewArrivals.tsx
│   │   ├── NewsletterPopup.tsx
│   │   ├── NotificationPreferences.tsx
│   │   ├── NotificationProvider.tsx
│   │   ├── OptimizedImage.tsx
│   │   ├── OrderTrackingBadge.tsx
│   │   ├── OrganizationSchema.tsx
│   │   ├── PageLoader.tsx
│   │   ├── Pagination.tsx
│   │   ├── ProductBadge.tsx
│   │   ├── ProductCard.tsx
│   │   ├── ProductFilters.tsx
│   │   ├── ProductGrid.tsx
│   │   ├── ProductRecommendations.tsx
│   │   ├── ProductSkeleton.tsx
│   │   ├── ProductStructuredData.tsx
│   │   ├── PromoBannerSlider.tsx
│   │   ├── PromoCodeInput.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── QuickView.tsx
│   │   ├── RealtimeIndicator.tsx
│   │   ├── RecentlyViewed.tsx
│   │   ├── RecentlyViewedProducts.tsx
│   │   ├── RelatedProducts.tsx
│   │   ├── ReviewForm.tsx
│   │   ├── ReviewsList.tsx
│   │   ├── SEOHead.tsx
│   │   ├── SaleCountdown.tsx
│   │   ├── SearchBar.tsx
│   │   ├── SectionHeader.tsx
│   │   ├── SmartRelatedProducts.tsx
│   │   ├── SocialIcons.tsx
│   │   ├── SocialShare.tsx
│   │   ├── StarRating.tsx
│   │   ├── StickyAddToCart.tsx
│   │   ├── StockIndicator.tsx
│   │   ├── ThemeToggle.tsx
│   │   ├── TrendingProducts.tsx
│   │   ├── TrustBadges.tsx
│   │   ├── TwoFactorSetup.tsx
│   │   ├── ViewingIndicator.tsx
│   │   ├── VirtualizedProductGrid.tsx
│   │   └── luxury.ts
│   ├── contexts/
│   │   ├── AbilityContext.tsx
│   │   ├── AdminAuthContext.tsx
│   │   ├── AuthContext.tsx
│   │   ├── AuthGateContext.tsx
│   │   ├── CartContext.tsx
│   │   ├── StoreSettingsContext.tsx
│   │   └── ThemeContext.tsx
│   ├── examples/
│   │   └── LuxuryUIExamples.tsx
│   ├── hooks/
│   │   ├── use-mobile.tsx
│   │   ├── use-toast.ts
│   │   ├── useAbility.ts
│   │   ├── useAdminDashboardStats.ts
│   │   ├── useAdminOrderTracking.ts
│   │   ├── useAdminProducts.ts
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
│   ├── index.css
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts
│   │       └── types.ts
│   ├── layouts/
│   │   ├── AdminLayout.tsx
│   │   └── EmployeeLayout.tsx
│   ├── lib/
│   │   ├── api/
│   │   │   ├── apiClient.ts
│   │   │   └── index.ts
│   │   ├── validation/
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
│   │   ├── invokeEdgeFunction.ts
│   │   ├── logger.ts
│   │   ├── productCache.ts
│   │   ├── productStorage.ts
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
│   ├── main.tsx
│   ├── pages/
│   │   ├── employee/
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
│   ├── types/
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
│   └── vite-env.d.ts
├── supabase/
│   ├── .gitignore
│   ├── .temp/
│   ├── config.toml
│   ├── functions/
│   │   ├── _shared/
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
│   │   ├── abandoned-cart-reminder/
│   │   ├── admin-inventory/
│   │   ├── admin-products/
│   │   ├── check-2fa-status/
│   │   ├── check-otp-rate-limit/
│   │   ├── check-rate-limit/
│   │   ├── checkout/
│   │   ├── get-admin-users/
│   │   ├── get-dashboard-stats/
│   │   ├── get-products-cached/
│   │   ├── get-recommendations/
│   │   ├── hire-applicant/
│   │   ├── manage-employee-role/
│   │   ├── newsletter-subscribe/
│   │   ├── newsletter-unsubscribe/
│   │   ├── remove-admin-role/
│   │   ├── resolve-auth-gate/
│   │   ├── send-2fa-code/
│   │   ├── send-bulk-email/
│   │   ├── send-contact-email/
│   │   ├── send-email-verification/
│   │   ├── send-lockout-notification/
│   │   ├── send-order-confirmation/
│   │   │   └── _templates/
│   │   ├── send-password-reset/
│   │   ├── send-review-notification/
│   │   ├── send-welcome-email/
│   │   ├── stripe-checkout/
│   │   ├── stripe-webhook/
│   │   ├── submit-job-application/
│   │   ├── toggle-2fa/
│   │   ├── verify-2fa-code/
│   │   ├── verify-admin/
│   │   ├── verify-email-code/
│   │   ├── verify-password-reset/
│   │   ├── verify-stripe-payment/
│   │   ├── ambient.d.ts
│   │   ├── deno.json
│   │   ├── deno.lock
│   │   ├── import_map.json
│   │   └── tsconfig.json
│   └── migrations/                 # 40+ SQL migration files
├── tailwind.config.ts
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
├── vite-env.d.ts
└── vite.config.ts
```

---

_Generated by FileTree Pro Extension_
