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

**Generated:** 5/17/2026, 6:50:50 PM
**Root Path:** `c:\Users\User\Documents\Github\luxees`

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
│   ├── CSV_IMPORT_GUIDE.md
│   ├── DEVELOPMENTxDEPLOMENT.md
│   ├── LICENCE
│   ├── LUXURY_UI_QUICK_REFERENCE.md
│   ├── README.md
│   ├── REVIEW_MODERATION_GUIDE.md
│   ├── SECURITY
│   └── google-auth-setup.md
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
├── src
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
│   │   │   ├── OrderDetailsDialog.tsx
│   │   │   ├── PermissionGuard.tsx
│   │   │   ├── ProductDialog.tsx
│   │   │   ├── ProtectedAdminRoute.tsx
│   │   │   ├── ProtectedRoleRoute.tsx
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
│   ├── contexts
│   │   ├── AbilityContext.tsx
│   │   ├── AdminAuthContext.tsx
│   │   ├── AuthContext.tsx
│   │   ├── CartContext.tsx
│   │   ├── StoreSettingsContext.tsx
│   │   └── ThemeContext.tsx
│   ├── examples
│   │   └── LuxuryUIExamples.tsx
│   ├── hooks
│   │   ├── use-mobile.tsx
│   │   ├── use-toast.ts
│   │   ├── useAbility.ts
│   │   ├── useAdminDashboardStats.ts
│   │   ├── useAdminOrderTracking.ts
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
│   │   ├── useProductView.ts
│   │   ├── useProducts.ts
│   │   ├── useRealtimeInventory.ts
│   │   ├── useReturns.ts
│   │   ├── useRoutePreload.ts
│   │   └── useVirtualization.ts
│   ├── integrations
│   │   └── supabase
│   │       ├── client.ts
│   │       ├── types.ts
│   │       └── types.ts.temp
│   ├── layouts
│   │   ├── AdminLayout.tsx
│   │   └── EmployeeLayout.tsx
│   ├── lib
│   │   ├── api
│   │   │   ├── apiClient.ts
│   │   │   └── index.ts
│   │   ├── validation
│   │   │   ├── checkout.ts
│   │   │   ├── index.ts
│   │   │   └── schemas.ts
│   │   ├── abilities.ts
│   │   ├── analytics.ts
│   │   ├── authSecurity.ts
│   │   ├── constants.ts
│   │   ├── csrf.ts
│   │   ├── csvImport.ts
│   │   ├── logger.ts
│   │   ├── productCache.ts
│   │   ├── queryClient.ts
│   │   ├── recommendationEngine.ts
│   │   ├── securityHeaders.ts
│   │   ├── sentry.ts
│   │   ├── storage.ts
│   │   ├── structuredData.ts
│   │   ├── structuredDataProduct.ts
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
│   │   │   ├── cors.ts
│   │   │   ├── errorHandler.ts
│   │   │   ├── logger.ts
│   │   │   ├── rateLimit.ts
│   │   │   ├── redis.ts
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
│   │   └── 20260331000000_fix_security_advisor.sql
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

_Generated by FileTree Pro Extension_
