# Master Feature Inventory - LUXEES E-Commerce Platform

**Generated:** May 30, 2026  
**Project:** LUXEES Premium Fashion E-Commerce Platform  
**Repository:** https://github.com/username/luxees  
**Live:** https://luxee-store.vercel.app

---

## Table of Contents

- [Customer-Facing Features](#customer-facing-features)
- [Authentication & Authorization](#authentication--authorization)
- [Admin Features](#admin-features)
- [Employee Features](#employee-features)
- [Content & Communication](#content--communication)
- [Integration Features](#integration-features)
- [Technical Features](#technical-features)
- [Backend Services](#backend-services)

---

## Customer-Facing Features

### Product Discovery & Browsing

| Feature Name               | Category          | Description                                                                 | Location                                                                                   | Status |
| -------------------------- | ----------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------ |
| Homepage                   | Product Discovery | Hero banners, trending products, new arrivals, best deals                   | [src/pages/Index.tsx](src/pages/Index.tsx)                                                 | Active |
| Product Listing            | Product Discovery | Searchable, filterable product catalog with pagination                      | [src/pages/Products.tsx](src/pages/Products.tsx)                                           | Active |
| Product Detail Page        | Product Discovery | Single product view with images, reviews, related products, recently viewed | [src/pages/ProductDetail.tsx](src/pages/ProductDetail.tsx)                                 | Active |
| New Arrivals Collection    | Product Discovery | Auto-curated collection of latest products                                  | [src/pages/NewArrivals.tsx](src/pages/NewArrivals.tsx)                                     | Active |
| Sale Event Page            | Product Discovery | Time-limited sale with countdown timer and promo code integration           | [src/pages/Sale.tsx](src/pages/Sale.tsx)                                                   | Active |
| Product Search             | Product Discovery | Global search bar with debounced suggestions and filters                    | [src/components/SearchBar.tsx](src/components/SearchBar.tsx)                               | Active |
| Product Filtering          | Product Discovery | Multi-filter panel (category, price range, size, rating, availability)      | [src/components/ProductFilters.tsx](src/components/ProductFilters.tsx)                     | Active |
| Product Grid Display       | Product Discovery | Responsive grid layout with lazy-loaded images                              | [src/components/ProductGrid.tsx](src/components/ProductGrid.tsx)                           | Active |
| Virtualized Product Grid   | Product Discovery | High-performance grid with virtualization for large catalogs                | [src/components/VirtualizedProductGrid.tsx](src/components/VirtualizedProductGrid.tsx)     | Active |
| Product Card Component     | Product Discovery | Reusable card showing image, price, rating, stock status, quick-view        | [src/components/ProductCard.tsx](src/components/ProductCard.tsx)                           | Active |
| Stock Indicator            | Product Discovery | Real-time stock status badge (low/out of stock)                             | [src/components/StockIndicator.tsx](src/components/StockIndicator.tsx)                     | Active |
| Product Badges             | Product Discovery | Sale/New/Featured/Trending badges on products                               | [src/components/ProductBadge.tsx](src/components/ProductBadge.tsx)                         | Active |
| Quick View Modal           | Product Discovery | Quick product preview without navigation                                    | [src/components/QuickView.tsx](src/components/QuickView.tsx)                               | Active |
| Product Recommendations    | Product Discovery | AI-powered product suggestions based on browsing history                    | [src/components/ProductRecommendations.tsx](src/components/ProductRecommendations.tsx)     | Active |
| Smart Related Products     | Product Discovery | ML-enhanced related products on detail pages                                | [src/components/SmartRelatedProducts.tsx](src/components/SmartRelatedProducts.tsx)         | Active |
| Frequently Bought Together | Product Discovery | Bundle suggestion component showing complementary products                  | [src/components/FrequentlyBoughtTogether.tsx](src/components/FrequentlyBoughtTogether.tsx) | Active |
| Recently Viewed Products   | Product Discovery | Widget showing customer's browsing history                                  | [src/components/RecentlyViewedProducts.tsx](src/components/RecentlyViewedProducts.tsx)     | Active |
| Size Guide                 | Product Discovery | Size chart reference for clothing                                           | [src/pages/SizeGuide.tsx](src/pages/SizeGuide.tsx)                                         | Active |

### Shopping Cart & Wishlist

| Feature Name           | Category | Description                                         | Location                                                                 | Status |
| ---------------------- | -------- | --------------------------------------------------- | ------------------------------------------------------------------------ | ------ |
| Shopping Cart          | Shopping | Full-featured cart with add/remove/quantity/persist | [src/pages/Cart.tsx](src/pages/Cart.tsx)                                 | Active |
| Guest Cart Persistence | Shopping | localStorage-based cart for unauthenticated users   | [src/lib/storage.ts](src/lib/storage.ts)                                 | Active |
| Add to Cart            | Shopping | Quick-add with size/variant selection               | [src/pages/ProductDetail.tsx](src/pages/ProductDetail.tsx)               | Active |
| Sticky Add to Cart Bar | Shopping | Mobile-optimized floating add-to-cart button        | [src/components/StickyAddToCart.tsx](src/components/StickyAddToCart.tsx) | Active |
| Cart Badge             | Shopping | Header cart item count indicator                    | [src/components/CartBadge.tsx](src/components/CartBadge.tsx)             | Active |
| Wishlist               | Shopping | Saved favorites with quick re-add to cart           | [src/pages/Wishlist.tsx](src/pages/Wishlist.tsx)                         | Active |
| Add to Wishlist        | Shopping | One-click save to favorites (heart icon)            | [src/hooks/useFavorites.ts](src/hooks/useFavorites.ts)                   | Active |

### Checkout & Payment

| Feature Name              | Category | Description                                          | Location                                                                                             | Status |
| ------------------------- | -------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------ |
| Multi-step Checkout       | Checkout | 4-step flow (contact, address, delivery, payment)    | [src/pages/Checkout.tsx](src/pages/Checkout.tsx)                                                     | Active |
| Contact Information Step  | Checkout | Email and phone collection with optional signup      | [src/components/checkout/ContactInformation.tsx](src/components/checkout/ContactInformation.tsx)     | Active |
| Shipping Address Step     | Checkout | Address form with saved address selector             | [src/components/checkout/ShippingAddress.tsx](src/components/checkout/ShippingAddress.tsx)           | Active |
| Saved Addresses           | Checkout | Customer address history with one-click selection    | [src/components/checkout/SavedAddressSelector.tsx](src/components/checkout/SavedAddressSelector.tsx) | Active |
| Delivery Method Selection | Checkout | Shipping option picker (standard/express with price) | [src/components/checkout/DeliveryMethod.tsx](src/components/checkout/DeliveryMethod.tsx)             | Active |
| Payment Method Selection  | Checkout | Payment provider selection (Stripe)                  | [src/components/checkout/PaymentMethod.tsx](src/components/checkout/PaymentMethod.tsx)               | Active |
| Order Summary             | Checkout | Real-time cart total with breakdown                  | [src/components/checkout/OrderSummary.tsx](src/components/checkout/OrderSummary.tsx)                 | Active |
| Promo Code Input          | Checkout | Apply discount codes with validation                 | [src/components/PromoCodeInput.tsx](src/components/PromoCodeInput.tsx)                               | Active |
| Stripe Payment Processing | Checkout | Secure credit card payment via Stripe Checkout       | [supabase/functions/stripe-checkout](supabase/functions/stripe-checkout)                             | Active |
| Order Confirmation        | Checkout | Post-purchase confirmation page with order details   | [src/pages/OrderSuccess.tsx](src/pages/OrderSuccess.tsx)                                             | Active |
| Order Confirmation Email  | Checkout | Automated order confirmation email via Resend        | [supabase/functions/send-order-confirmation](supabase/functions/send-order-confirmation)             | Active |

### Orders & Tracking

| Feature Name             | Category | Description                                                          | Location                                                                       | Status |
| ------------------------ | -------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------ |
| Order History            | Orders   | Customer's complete order list with status                           | [src/pages/OrderHistory.tsx](src/pages/OrderHistory.tsx)                       | Active |
| Real-time Order Tracking | Orders   | Live order status with delivery updates                              | [src/pages/TrackOrder.tsx](src/pages/TrackOrder.tsx)                           | Active |
| Order Status Timeline    | Orders   | Visual timeline of order progress (processing → shipped → delivered) | [src/components/OrderTrackingBadge.tsx](src/components/OrderTrackingBadge.tsx) | Active |
| Return Request           | Orders   | Initiate product return with reason and photos                       | [src/pages/Returns.tsx](src/pages/Returns.tsx)                                 | Active |

### Customer Account & Settings

| Feature Name             | Category | Description                                         | Location                                                                                 | Status |
| ------------------------ | -------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------ |
| User Profile             | Account  | View/edit customer name, email, phone               | [src/pages/Profile.tsx](src/pages/Profile.tsx)                                           | Active |
| Account Settings         | Account  | Password, 2FA, notification preferences             | [src/pages/AccountSettings.tsx](src/pages/AccountSettings.tsx)                           | Active |
| Saved Addresses          | Account  | Manage shipping addresses (add/edit/delete)         | [src/pages/AddressOnboarding.tsx](src/pages/AddressOnboarding.tsx)                       | Active |
| Email OTP 2FA Setup      | Account  | Enable two-factor auth via email verification codes | [src/components/EmailTwoFactorSetup.tsx](src/components/EmailTwoFactorSetup.tsx)         | Active |
| Authenticator App 2FA    | Account  | TOTP-based 2FA using Google Authenticator           | [src/components/TwoFactorSetup.tsx](src/components/TwoFactorSetup.tsx)                   | Active |
| Notification Preferences | Account  | Customize email/push notification settings          | [src/components/NotificationPreferences.tsx](src/components/NotificationPreferences.tsx) | Active |
| Push Notifications       | Account  | Browser push notification registration and receipt  | [src/components/NotificationProvider.tsx](src/components/NotificationProvider.tsx)       | Active |

### Product Reviews & Ratings

| Feature Name          | Category | Description                                              | Location                                                         | Status |
| --------------------- | -------- | -------------------------------------------------------- | ---------------------------------------------------------------- | ------ |
| Review Submission     | Reviews  | Submit product review with rating and photos             | [src/components/ReviewForm.tsx](src/components/ReviewForm.tsx)   | Active |
| Review Display        | Reviews  | List of verified customer reviews with moderation status | [src/components/ReviewsList.tsx](src/components/ReviewsList.tsx) | Active |
| Star Rating Component | Reviews  | 5-star interactive rating display and selector           | [src/components/StarRating.tsx](src/components/StarRating.tsx)   | Active |

### Content Pages

| Feature Name     | Category | Description                                             | Location                                                   | Status |
| ---------------- | -------- | ------------------------------------------------------- | ---------------------------------------------------------- | ------ |
| Blog             | Content  | Blog article listing with categories and search         | [src/pages/Blog.tsx](src/pages/Blog.tsx)                   | Active |
| Blog Post        | Content  | Full blog article with metadata, author, published date | [src/pages/BlogPost.tsx](src/pages/BlogPost.tsx)           | Active |
| FAQ Page         | Content  | Frequently asked questions and answers                  | [src/pages/FAQ.tsx](src/pages/FAQ.tsx)                     | Active |
| About Us         | Content  | Store information and mission statement                 | [src/pages/AboutUs.tsx](src/pages/AboutUs.tsx)             | Active |
| Careers Page     | Content  | Job listings and careers information                    | [src/pages/Careers.tsx](src/pages/Careers.tsx)             | Active |
| Contact Form     | Content  | Customer inquiry form                                   | [src/pages/Contact.tsx](src/pages/Contact.tsx)             | Active |
| Shipping Info    | Content  | Pakistan shipping carriers and delivery info            | [src/pages/ShippingInfo.tsx](src/pages/ShippingInfo.tsx)   | Active |
| Privacy Policy   | Content  | GDPR/privacy documentation                              | [src/pages/PrivacyPolicy.tsx](src/pages/PrivacyPolicy.tsx) | Active |
| Terms of Service | Content  | Terms and conditions                                    | [src/pages/Terms.tsx](src/pages/Terms.tsx)                 | Active |

### Promotional Features

| Feature Name            | Category    | Description                                          | Location                                                                           | Status |
| ----------------------- | ----------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------- | ------ |
| Promo Banner Slider     | Promotional | Rotating homepage banners with CTAs                  | [src/components/PromoBannerSlider.tsx](src/components/PromoBannerSlider.tsx)       | Active |
| Advertisement Popups    | Promotional | Admin-managed popups (exit-intent, timed, on-scroll) | [src/components/AdvertisementPopup.tsx](src/components/AdvertisementPopup.tsx)     | Active |
| Newsletter Popup        | Promotional | Email capture popup with exit-intent                 | [src/components/NewsletterPopup.tsx](src/components/NewsletterPopup.tsx)           | Active |
| Newsletter Subscription | Promotional | Email list signup with double opt-in                 | [supabase/functions/newsletter-subscribe](supabase/functions/newsletter-subscribe) | Active |
| Newsletter Unsubscribe  | Promotional | One-click unsubscribe link in emails                 | [src/pages/Unsubscribe.tsx](src/pages/Unsubscribe.tsx)                             | Active |
| Sale Countdown          | Promotional | Countdown timer for sale events                      | [src/components/SaleCountdown.tsx](src/components/SaleCountdown.tsx)               | Active |

---

## Authentication & Authorization

### Authentication Methods

| Feature Name        | Category       | Description                                             | Location                                                                           | Status |
| ------------------- | -------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------ |
| Email/Password Auth | Authentication | Standard email signup and login via Supabase            | [src/pages/Auth.tsx](src/pages/Auth.tsx)                                           | Active |
| Google OAuth 2.0    | Authentication | Sign in with Google (OAuth 2.0 flow)                    | [src/pages/Auth.tsx](src/pages/Auth.tsx)                                           | Active |
| Password Reset Flow | Authentication | Forgot password email with reset link                   | [src/pages/ForgotPassword.tsx](src/pages/ForgotPassword.tsx)                       | Active |
| Email OTP 2FA       | Authentication | Email-based one-time password for login verification    | [supabase/functions/send-2fa-code](supabase/functions/send-2fa-code)               | Active |
| TOTP 2FA            | Authentication | Authenticator app (Google Authenticator, Authy) support | [supabase/functions/toggle-2fa](supabase/functions/toggle-2fa)                     | Active |
| OTP Rate Limiting   | Authentication | Prevent brute-force OTP attempts                        | [supabase/functions/check-otp-rate-limit](supabase/functions/check-otp-rate-limit) | Active |
| Account Lockout     | Authentication | Temporary account lockout after failed login attempts   | [src/lib/authSecurity.ts](src/lib/authSecurity.ts)                                 | Active |
| Session Management  | Authentication | Automatic token refresh and session persistence         | [src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx)                       | Active |
| Auto Logout         | Authentication | Session invalidation on logout                          | [src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx)                       | Active |

### Authorization & Permissions

| Feature Name                     | Category      | Description                                                      | Location                                                                                     | Status |
| -------------------------------- | ------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------ |
| Role-Based Access Control (RBAC) | Authorization | 8-role permission hierarchy (admin, employees, customer, public) | [src/lib/abilities.ts](src/lib/abilities.ts)                                                 | Active |
| CASL Permission System           | Authorization | Client-side permission evaluation using CASL library             | [src/contexts/AbilityContext.tsx](src/contexts/AbilityContext.tsx)                           | Active |
| Row-Level Security (RLS)         | Authorization | Server-side PostgreSQL policies enforcing data access            | [supabase/migrations/](supabase/migrations/)                                                 | Active |
| Protected Routes (Customer)      | Authorization | Route guard for authenticated customers                          | [src/components/ProtectedRoute.tsx](src/components/ProtectedRoute.tsx)                       | Active |
| Protected Routes (Admin)         | Authorization | Route guard for admin-only pages                                 | [src/components/admin/ProtectedAdminRoute.tsx](src/components/admin/ProtectedAdminRoute.tsx) | Active |
| Protected Routes (Employee)      | Authorization | Route guard for employee-only pages with role check              | [src/components/admin/ProtectedRoleRoute.tsx](src/components/admin/ProtectedRoleRoute.tsx)   | Active |
| Permission Guard Component       | Authorization | Conditional rendering based on CASL ability                      | [src/components/admin/PermissionGuard.tsx](src/components/admin/PermissionGuard.tsx)         | Active |

---

## Admin Features

### Dashboard & Analytics

| Feature Name         | Category | Description                                            | Location                                                                         | Status |
| -------------------- | -------- | ------------------------------------------------------ | -------------------------------------------------------------------------------- | ------ |
| Admin Dashboard      | Admin    | KPI overview (revenue, orders, users, conversion rate) | [src/pages/AdminDashboard.tsx](src/pages/AdminDashboard.tsx)                     | Active |
| Extended Analytics   | Admin    | Charts, trends, revenue graphs, order trends           | [src/pages/AdminAnalytics.tsx](src/pages/AdminAnalytics.tsx)                     | Active |
| Dashboard Statistics | Admin    | Real-time KPI data fetching                            | [supabase/functions/get-dashboard-stats](supabase/functions/get-dashboard-stats) | Active |

### Product Management

| Feature Name         | Category | Description                                                | Location                                                                         | Status |
| -------------------- | -------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------- | ------ |
| Product CRUD         | Admin    | Create, read, update, delete products                      | [src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx)                       | Active |
| Product Dialog       | Admin    | Form for adding/editing products with variants             | [src/components/admin/ProductDialog.tsx](src/components/admin/ProductDialog.tsx) | Active |
| CSV Product Import   | Admin    | Bulk product import from CSV file                          | [src/lib/csvImport.ts](src/lib/csvImport.ts)                                     | Active |
| CSV Product Export   | Admin    | Export products to CSV for external processing             | [src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx)                       | Active |
| Category Management  | Admin    | Add, edit, delete product categories                       | [src/pages/AdminCategories.tsx](src/pages/AdminCategories.tsx)                   | Active |
| Product Collections  | Admin    | Group products into collections                            | [src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx)                       | Active |
| Inventory Management | Admin    | Track and update product stock levels                      | [supabase/functions/admin-inventory](supabase/functions/admin-inventory)         | Active |
| Atomic Stock Updates | Admin    | Lock-based atomic inventory operations to prevent oversell | [supabase/migrations/](supabase/migrations/)                                     | Active |

### Order Management

| Feature Name          | Category | Description                                      | Location                                                                                               | Status |
| --------------------- | -------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------ |
| Order List            | Admin    | View all customer orders with filters and search | [src/pages/AdminOrders.tsx](src/pages/AdminOrders.tsx)                                                 | Active |
| Order Details Dialog  | Admin    | Full order view with line items, address, status | [src/components/admin/OrderDetailsDialog.tsx](src/components/admin/OrderDetailsDialog.tsx)             | Active |
| Order Status Tracking | Admin    | Update and monitor order fulfillment status      | [src/pages/AdminOrders.tsx](src/pages/AdminOrders.tsx)                                                 | Active |
| Delivery Assignment   | Admin    | Assign orders to delivery staff members          | [src/components/admin/DeliveryAssignmentDialog.tsx](src/components/admin/DeliveryAssignmentDialog.tsx) | Active |
| Return Management     | Admin    | Process customer return requests                 | [src/pages/AdminReturns.tsx](src/pages/AdminReturns.tsx)                                               | Active |

### Discount & Sales Management

| Feature Name            | Category | Description                                         | Location                                                                                   | Status |
| ----------------------- | -------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------ |
| Promo Code Creation     | Admin    | Create fixed/percentage discounts with usage limits | [src/pages/AdminDiscountCodes.tsx](src/pages/AdminDiscountCodes.tsx)                       | Active |
| Discount Code Dialog    | Admin    | Form for creating/editing discount codes            | [src/components/admin/DiscountCodeDialog.tsx](src/components/admin/DiscountCodeDialog.tsx) | Active |
| Sale Event Management   | Admin    | Create time-limited sales with start/end dates      | [src/pages/AdminSale.tsx](src/pages/AdminSale.tsx)                                         | Active |
| Sale Product Assignment | Admin    | Add/remove products from sale events                | [src/pages/AdminSale.tsx](src/pages/AdminSale.tsx)                                         | Active |

### Employee Management

| Feature Name                  | Category | Description                                       | Location                                                                           | Status |
| ----------------------------- | -------- | ------------------------------------------------- | ---------------------------------------------------------------------------------- | ------ |
| Employee User Management      | Admin    | Add, remove, and manage employee accounts         | [src/pages/AdminEmployees.tsx](src/pages/AdminEmployees.tsx)                       | Active |
| Role Assignment               | Admin    | Assign roles (delivery, warehouse, support, etc.) | [src/pages/AdminEmployees.tsx](src/pages/AdminEmployees.tsx)                       | Active |
| Employee Role Hierarchy       | Admin    | 5 employee role types with distinct permissions   | [src/lib/abilities.ts](src/lib/abilities.ts)                                       | Active |
| Manage Employee Role Function | Admin    | Server-side employee role assignment              | [supabase/functions/manage-employee-role](supabase/functions/manage-employee-role) | Active |

### Customer Management

| Feature Name               | Category | Description                                      | Location                                             | Status |
| -------------------------- | -------- | ------------------------------------------------ | ---------------------------------------------------- | ------ |
| Customer User List         | Admin    | View all registered customers with search/filter | [src/pages/AdminUsers.tsx](src/pages/AdminUsers.tsx) | Active |
| Customer Details           | Admin    | View customer profile, orders, addresses         | [src/pages/AdminUsers.tsx](src/pages/AdminUsers.tsx) | Active |
| Customer Status Management | Admin    | Deactivate/reactivate customer accounts          | [src/pages/AdminUsers.tsx](src/pages/AdminUsers.tsx) | Active |

### Content Management

| Feature Name           | Category | Description                                      | Location                                                         | Status |
| ---------------------- | -------- | ------------------------------------------------ | ---------------------------------------------------------------- | ------ |
| Blog Post Editor       | Admin    | WYSIWYG editor for blog posts (Tiptap)           | [src/pages/AdminBlog.tsx](src/pages/AdminBlog.tsx)               | Active |
| Rich Text Editing      | Admin    | Full HTML editing with formatting, images, links | [src/pages/AdminBlog.tsx](src/pages/AdminBlog.tsx)               | Active |
| FAQ Management         | Admin    | Create, edit, delete FAQ entries                 | [src/pages/AdminFAQ.tsx](src/pages/AdminFAQ.tsx)                 | Active |
| Job Posting Management | Admin    | Post and manage job listings                     | [src/pages/AdminJobPostings.tsx](src/pages/AdminJobPostings.tsx) | Active |

### Review Moderation

| Feature Name                | Category | Description                                | Location                                                 | Status |
| --------------------------- | -------- | ------------------------------------------ | -------------------------------------------------------- | ------ |
| Review Moderation Dashboard | Admin    | List pending and approved customer reviews | [src/pages/AdminReviews.tsx](src/pages/AdminReviews.tsx) | Active |
| Review Approval/Rejection   | Admin    | Approve or reject customer product reviews | [src/pages/AdminReviews.tsx](src/pages/AdminReviews.tsx) | Active |
| Review Featuring            | Admin    | Mark reviews as featured/highlighted       | [src/pages/AdminReviews.tsx](src/pages/AdminReviews.tsx) | Active |
| Review Moderation History   | Admin    | Track moderation actions and timeline      | [supabase/migrations/](supabase/migrations/)             | Active |

### Email Management

| Feature Name              | Category | Description                                   | Location                                                                                 | Status |
| ------------------------- | -------- | --------------------------------------------- | ---------------------------------------------------------------------------------------- | ------ |
| Email Template Management | Admin    | Create and edit email templates for campaigns | [src/pages/AdminEmailTemplates.tsx](src/pages/AdminEmailTemplates.tsx)                   | Active |
| Email Campaign Creation   | Admin    | Send bulk emails to customers                 | [src/pages/AdminEmails.tsx](src/pages/AdminEmails.tsx)                                   | Active |
| Bulk Email Tool           | Admin    | WYSIWYG email composer and send               | [src/components/admin/BulkEmailTool.tsx](src/components/admin/BulkEmailTool.tsx)         | Active |
| Email Campaign Tracking   | Admin    | Monitor campaign open/click rates             | [src/pages/AdminEmails.tsx](src/pages/AdminEmails.tsx)                                   | Active |
| Abandoned Cart Email      | Admin    | Automated recovery emails for abandoned carts | [supabase/functions/abandoned-cart-reminder](supabase/functions/abandoned-cart-reminder) | Active |

### Job Applicant Tracking

| Feature Name                | Category | Description                                    | Location                                                                 | Status |
| --------------------------- | -------- | ---------------------------------------------- | ------------------------------------------------------------------------ | ------ |
| Job Application Review      | Admin    | View and manage job applications               | [src/pages/AdminJobApplications.tsx](src/pages/AdminJobApplications.tsx) | Active |
| Hire Applicant              | Admin    | Move applicant through hiring workflow         | [supabase/functions/hire-applicant](supabase/functions/hire-applicant)   | Active |
| Application Tracking System | Admin    | Track applicant status from submission to hire | [src/pages/AdminJobApplications.tsx](src/pages/AdminJobApplications.tsx) | Active |

### Advertisement Management

| Feature Name          | Category | Description                                | Location                                                               | Status |
| --------------------- | -------- | ------------------------------------------ | ---------------------------------------------------------------------- | ------ |
| Advertisement Manager | Admin    | Create and manage banners and popups       | [src/pages/AdminAdvertisements.tsx](src/pages/AdminAdvertisements.tsx) | Active |
| Ad Scheduling         | Admin    | Set start/end dates and display conditions | [src/pages/AdminAdvertisements.tsx](src/pages/AdminAdvertisements.tsx) | Active |

### Analytics & Insights

| Feature Name            | Category | Description                                  | Location                                                               | Status |
| ----------------------- | -------- | -------------------------------------------- | ---------------------------------------------------------------------- | ------ |
| Abandoned Cart Tracking | Admin    | List customers with abandoned shopping carts | [src/pages/AdminAbandonedCarts.tsx](src/pages/AdminAbandonedCarts.tsx) | Active |
| Order Trends            | Admin    | Visualize order volume and revenue trends    | [src/pages/AdminAnalytics.tsx](src/pages/AdminAnalytics.tsx)           | Active |
| Customer Insights       | Admin    | View top customers, repeat purchase rate     | [src/pages/AdminAnalytics.tsx](src/pages/AdminAnalytics.tsx)           | Active |

### Communication

| Feature Name   | Category | Description                             | Location                                                               | Status |
| -------------- | -------- | --------------------------------------- | ---------------------------------------------------------------------- | ------ |
| Message Inbox  | Admin    | View and respond to customer messages   | [src/pages/AdminMessages.tsx](src/pages/AdminMessages.tsx)             | Active |
| Per-Order Chat | Admin    | Chat with customer about specific order | [src/components/chat/OrderChat.tsx](src/components/chat/OrderChat.tsx) | Active |

### Admin Account Settings

| Feature Name   | Category | Description                           | Location                                                                 | Status |
| -------------- | -------- | ------------------------------------- | ------------------------------------------------------------------------ | ------ |
| Admin Settings | Admin    | Admin account profile and preferences | [src/pages/AdminAccountSettings.tsx](src/pages/AdminAccountSettings.tsx) | Active |

---

## Employee Features

### Employee Dashboards

| Feature Name              | Category | Description                                 | Location                                                                                         | Status |
| ------------------------- | -------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------ |
| Employee Dashboard        | Employee | Overview of employee responsibilities       | [src/pages/employee/Dashboard.tsx](src/pages/employee/Dashboard.tsx)                             | Active |
| Employee Orders           | Employee | Order visibility for support & warehouse    | [src/pages/employee/EmployeeOrders.tsx](src/pages/employee/EmployeeOrders.tsx)                   | Active |
| Employee Inventory        | Employee | Inventory access for warehouse staff        | [src/pages/employee/EmployeeInventory.tsx](src/pages/employee/EmployeeInventory.tsx)             | Active |
| Employee Customers        | Employee | Customer list for support team              | [src/pages/employee/EmployeeCustomers.tsx](src/pages/employee/EmployeeCustomers.tsx)             | Active |
| Delivery Dashboard        | Employee | Delivery staff order assignments and status | [src/pages/employee/DeliveryDashboard.tsx](src/pages/employee/DeliveryDashboard.tsx)             | Active |
| Warehouse Dashboard       | Employee | Warehouse staff inventory and picking tasks | [src/pages/employee/WarehouseDashboard.tsx](src/pages/employee/WarehouseDashboard.tsx)           | Active |
| Support Dashboard         | Employee | Support team customer service queue         | [src/pages/employee/SupportDashboard.tsx](src/pages/employee/SupportDashboard.tsx)               | Active |
| Product Manager Dashboard | Employee | Product manager dashboard                   | [src/pages/employee/ProductManagerDashboard.tsx](src/pages/employee/ProductManagerDashboard.tsx) | Active |
| Content Creator Dashboard | Employee | Content creator dashboard                   | [src/pages/employee/ContentCreatorDashboard.tsx](src/pages/employee/ContentCreatorDashboard.tsx) | Active |
| Employee Navigation       | Employee | Role-specific navigation for employees      | [src/components/employee/EmployeeNavigation.tsx](src/components/employee/EmployeeNavigation.tsx) | Active |

### Employee Visibility & Permissions

| Feature Name                   | Category | Description                                    | Location                                     | Status |
| ------------------------------ | -------- | ---------------------------------------------- | -------------------------------------------- | ------ |
| Order Visibility for Delivery  | Employee | Delivery staff see only assigned orders        | [supabase/migrations/](supabase/migrations/) | Active |
| Inventory Access for Warehouse | Employee | Warehouse staff have full inventory visibility | [supabase/migrations/](supabase/migrations/) | Active |
| Support Ticket Access          | Employee | Support staff can view and respond to tickets  | [supabase/migrations/](supabase/migrations/) | Active |

---

## Content & Communication

### Blog & Articles

| Feature Name      | Category | Description                                    | Location                                                               | Status |
| ----------------- | -------- | ---------------------------------------------- | ---------------------------------------------------------------------- | ------ |
| Blog Listing      | Content  | Display all published blog posts               | [src/pages/Blog.tsx](src/pages/Blog.tsx)                               | Active |
| Blog Post Display | Content  | Render individual blog article with formatting | [src/pages/BlogPost.tsx](src/pages/BlogPost.tsx)                       | Active |
| Blog Post Schema  | Content  | JSON-LD structured data for blog posts (SEO)   | [src/components/BlogPostSchema.tsx](src/components/BlogPostSchema.tsx) | Active |

### FAQ System

| Feature Name | Category | Description                                    | Location                               | Status |
| ------------ | -------- | ---------------------------------------------- | -------------------------------------- | ------ |
| FAQ Page     | Content  | Display frequently asked questions and answers | [src/pages/FAQ.tsx](src/pages/FAQ.tsx) | Active |
| FAQ Search   | Content  | Search FAQ entries by keyword                  | [src/pages/FAQ.tsx](src/pages/FAQ.tsx) | Active |

### Job Postings

| Feature Name               | Category | Description                               | Location                                                                               | Status |
| -------------------------- | -------- | ----------------------------------------- | -------------------------------------------------------------------------------------- | ------ |
| Job Listings Page          | Content  | Display all open positions                | [src/pages/Careers.tsx](src/pages/Careers.tsx)                                         | Active |
| Job Application Modal      | Content  | Apply for jobs directly from careers page | [src/components/JobApplicationDialog.tsx](src/components/JobApplicationDialog.tsx)     | Active |
| Job Application Submission | Content  | Submit application with CV/portfolio      | [supabase/functions/submit-job-application](supabase/functions/submit-job-application) | Active |

---

## Integration Features

### Payment Integration

| Feature Name            | Category | Description                                    | Location                                                                             | Status |
| ----------------------- | -------- | ---------------------------------------------- | ------------------------------------------------------------------------------------ | ------ |
| Stripe Checkout Session | Payment  | Create Stripe checkout session during purchase | [supabase/functions/stripe-checkout](supabase/functions/stripe-checkout)             | Active |
| Stripe Webhook Handler  | Payment  | Process Stripe payment confirmation webhooks   | [supabase/functions/stripe-webhook](supabase/functions/stripe-webhook)               | Active |
| Payment Verification    | Payment  | Verify payment success after webhook           | [supabase/functions/verify-stripe-payment](supabase/functions/verify-stripe-payment) | Active |
| Payment Records         | Payment  | Store and audit all payment transactions       | [supabase/migrations/](supabase/migrations/)                                         | Active |

### Email Delivery Integration

| Feature Name              | Category | Description                                | Location                                                                                   | Status |
| ------------------------- | -------- | ------------------------------------------ | ------------------------------------------------------------------------------------------ | ------ |
| Resend Email API          | Email    | Send emails via Resend (European provider) | All edge functions with email                                                              | Active |
| Order Confirmation Email  | Email    | Automated email after order placement      | [supabase/functions/send-order-confirmation](supabase/functions/send-order-confirmation)   | Active |
| Welcome Email             | Email    | Welcome message after account creation     | [supabase/functions/send-welcome-email](supabase/functions/send-welcome-email)             | Active |
| 2FA Email OTP             | Email    | One-time password via email for 2FA        | [supabase/functions/send-2fa-code](supabase/functions/send-2fa-code)                       | Active |
| Password Reset Email      | Email    | Password reset link via email              | [supabase/functions/send-password-reset](supabase/functions/send-password-reset)           | Active |
| Contact Form Email        | Email    | User inquiry forwarded to support          | [supabase/functions/send-contact-email](supabase/functions/send-contact-email)             | Active |
| Review Notification Email | Email    | Notify admin of new reviews                | [supabase/functions/send-review-notification](supabase/functions/send-review-notification) | Active |
| Bulk Email Campaigns      | Email    | Send bulk emails to subscriber lists       | [supabase/functions/send-bulk-email](supabase/functions/send-bulk-email)                   | Active |

### Analytics Integration

| Feature Name        | Category  | Description                          | Location                                                     | Status |
| ------------------- | --------- | ------------------------------------ | ------------------------------------------------------------ | ------ |
| Google Analytics 4  | Analytics | Page views and custom event tracking | [src/hooks/usePageTracking.ts](src/hooks/usePageTracking.ts) | Active |
| Product View Events | Analytics | Track when users view products       | [src/lib/analytics.ts](src/lib/analytics.ts)                 | Active |
| Purchase Events     | Analytics | Track completed transactions         | [src/lib/analytics.ts](src/lib/analytics.ts)                 | Active |

### Error Tracking Integration

| Feature Name           | Category       | Description                              | Location                                                             | Status |
| ---------------------- | -------------- | ---------------------------------------- | -------------------------------------------------------------------- | ------ |
| Sentry Frontend        | Error Tracking | Capture frontend JavaScript errors       | [src/lib/sentry.ts](src/lib/sentry.ts)                               | Active |
| Sentry Backend         | Error Tracking | Capture edge function errors             | [supabase/functions/](supabase/functions/)                           | Active |
| Error Boundaries       | Error Tracking | React error boundary with Sentry logging | [src/components/ErrorBoundary.tsx](src/components/ErrorBoundary.tsx) | Active |
| Performance Monitoring | Error Tracking | Track frontend performance metrics       | [src/lib/sentry.ts](src/lib/sentry.ts)                               | Active |

### Caching Integration

| Feature Name           | Category | Description                               | Location                                                                         | Status |
| ---------------------- | -------- | ----------------------------------------- | -------------------------------------------------------------------------------- | ------ |
| Upstash Redis Caching  | Caching  | Cache product data and API responses      | [src/lib/productCache.ts](src/lib/productCache.ts)                               | Active |
| Product Cache Function | Caching  | Edge function that serves cached products | [supabase/functions/get-products-cached](supabase/functions/get-products-cached) | Active |
| Rate Limiting Cache    | Caching  | Track rate limit counts via Redis         | [supabase/functions/check-rate-limit](supabase/functions/check-rate-limit)       | Active |

---

## Technical Features

### Frontend Architecture

| Feature Name                | Category | Description                                            | Location                                 | Status |
| --------------------------- | -------- | ------------------------------------------------------ | ---------------------------------------- | ------ |
| React 19 SPA                | Frontend | Single-page application with React 19 and SWC compiler | [src/main.tsx](src/main.tsx)             | Active |
| TypeScript                  | Frontend | Full TypeScript support with strict checks             | [tsconfig.json](tsconfig.json)           | Active |
| Vite Build Tool             | Frontend | Fast build and dev server                              | [vite.config.ts](vite.config.ts)         | Active |
| Tailwind CSS                | Frontend | Utility-first CSS framework with custom theme          | [tailwind.config.ts](tailwind.config.ts) | Active |
| React Router                | Frontend | Client-side routing with lazy-loaded pages             | [src/App.tsx](src/App.tsx)               | Active |
| Shadcn/UI Component Library | Frontend | Radix UI primitives with Tailwind styling              | [src/components/ui/](src/components/ui/) | Active |
| Lucide React Icons          | Frontend | Modern icon library                                    | [src/components/](src/components/)       | Active |

### State Management

| Feature Name                 | Category | Description                                       | Location                                         | Status |
| ---------------------------- | -------- | ------------------------------------------------- | ------------------------------------------------ | ------ |
| TanStack Query (React Query) | State    | Server state management with caching              | [src/lib/queryClient.ts](src/lib/queryClient.ts) | Active |
| React Context                | State    | Client state (auth, theme, ability)               | [src/contexts/](src/contexts/)                   | Active |
| Custom Hooks                 | State    | Business logic hooks (useCart, useProducts, etc.) | [src/hooks/](src/hooks/)                         | Active |
| Auth Context Hook            | State    | Access auth context from any component            | [src/hooks/useAuth.ts](src/hooks/useAuth.ts)     | Active |
| localStorage Persistence     | State    | Guest cart and user preferences persistence       | [src/lib/storage.ts](src/lib/storage.ts)         | Active |

### Performance Optimization

| Feature Name       | Category    | Description                                   | Location                                                                               | Status |
| ------------------ | ----------- | --------------------------------------------- | -------------------------------------------------------------------------------------- | ------ |
| Code Splitting     | Performance | Lazy-loaded page components                   | [src/App.tsx](src/App.tsx)                                                             | Active |
| Image Optimization | Performance | IntersectionObserver-based image lazy loading | [src/components/OptimizedImage.tsx](src/components/OptimizedImage.tsx)                 | Active |
| Virtual Scrolling  | Performance | Virtualization for large product lists        | [src/components/VirtualizedProductGrid.tsx](src/components/VirtualizedProductGrid.tsx) | Active |
| Memoization        | Performance | React.memo for expensive components           | [src/components/MemoizedProductCard.tsx](src/components/MemoizedProductCard.tsx)       | Active |
| Route Preloading   | Performance | Anticipatory route chunk preloading           | [src/hooks/useRoutePreload.ts](src/hooks/useRoutePreload.ts)                           | Active |
| Product Cache      | Performance | Upstash Redis-backed product caching          | [src/lib/productCache.ts](src/lib/productCache.ts)                                     | Active |

### Form Handling & Validation

| Feature Name             | Category | Description                              | Location                                                         | Status |
| ------------------------ | -------- | ---------------------------------------- | ---------------------------------------------------------------- | ------ |
| React Hook Form          | Forms    | Form state and validation management     | [src/lib/validation/schemas.ts](src/lib/validation/schemas.ts)   | Active |
| Zod Schema Validation    | Forms    | TypeScript-first schema validation       | [src/lib/validation/schemas.ts](src/lib/validation/schemas.ts)   | Active |
| Checkout Form Validation | Forms    | Multi-step checkout form with validation | [src/lib/validation/checkout.ts](src/lib/validation/checkout.ts) | Active |

### Security Features

| Feature Name             | Category | Description                           | Location                                     | Status |
| ------------------------ | -------- | ------------------------------------- | -------------------------------------------- | ------ |
| CSRF Protection          | Security | Cross-site request forgery prevention | [src/lib/csrf.ts](src/lib/csrf.ts)           | Active |
| Row-Level Security (RLS) | Security | PostgreSQL policies for data access   | [supabase/migrations/](supabase/migrations/) | Active |
| CASL Authorization       | Security | Client-side permission enforcement    | [src/lib/abilities.ts](src/lib/abilities.ts) | Active |
| Security Headers         | Security | X-Frame-Options, CSP, HSTS, etc.      | [vercel.json](vercel.json)                   | Active |
| HTML Sanitization        | Security | DOMPurify for user-generated content  | Package dependency                           | Active |
| PKCE OAuth Flow          | Security | Proof Key for Code Exchange for OAuth | Supabase Auth                                | Active |

### SEO Features

| Feature Name             | Category | Description                          | Location                                                                             | Status |
| ------------------------ | -------- | ------------------------------------ | ------------------------------------------------------------------------------------ | ------ |
| Dynamic Meta Tags        | SEO      | React Helmet for page title and meta | [src/components/SEOHead.tsx](src/components/SEOHead.tsx)                             | Active |
| Product Schema (JSON-LD) | SEO      | Structured data for products         | [src/components/ProductStructuredData.tsx](src/components/ProductStructuredData.tsx) | Active |
| Blog Schema (JSON-LD)    | SEO      | Structured data for blog posts       | [src/components/BlogPostSchema.tsx](src/components/BlogPostSchema.tsx)               | Active |
| Organization Schema      | SEO      | Organization structured data         | [src/components/OrganizationSchema.tsx](src/components/OrganizationSchema.tsx)       | Active |
| Robots.txt               | SEO      | Search engine crawler directives     | [public/robots.txt](public/robots.txt)                                               | Active |
| Sitemap.xml              | SEO      | XML sitemap for search engines       | [public/sitemap.xml](public/sitemap.xml)                                             | Active |
| Open Graph Meta Tags     | SEO      | Social media sharing metadata        | [src/components/SEOHead.tsx](src/components/SEOHead.tsx)                             | Active |

### PWA Features

| Feature Name     | Category | Description                           | Location                                     | Status |
| ---------------- | -------- | ------------------------------------- | -------------------------------------------- | ------ |
| Web App Manifest | PWA      | App metadata for installability       | [public/manifest.json](public/manifest.json) | Active |
| Service Worker   | PWA      | Offline support and caching strategy  | [vite.config.ts](vite.config.ts)             | Active |
| Auto-Update      | PWA      | Automatic app update on new version   | [vite.config.ts](vite.config.ts)             | Active |
| App Shortcuts    | PWA      | Quick action shortcuts (Shop, Orders) | [public/manifest.json](public/manifest.json) | Active |

### Accessibility

| Feature Name         | Category      | Description                                | Location                                                                   | Status |
| -------------------- | ------------- | ------------------------------------------ | -------------------------------------------------------------------------- | ------ |
| Skip to Content Link | Accessibility | Accessibility navigation shortcut          | [src/components/AccessibilityNav.tsx](src/components/AccessibilityNav.tsx) | Active |
| ARIA Labels          | Accessibility | Screen reader friendly labels              | Throughout components                                                      | Active |
| Keyboard Navigation  | Accessibility | Full keyboard support for all interactions | Radix UI primitives                                                        | Active |
| Color Contrast       | Accessibility | WCAG compliant color contrast ratios       | [tailwind.config.ts](tailwind.config.ts)                                   | Active |

### UI/UX Components

| Feature Name        | Category | Description                                            | Location                                                                 | Status |
| ------------------- | -------- | ------------------------------------------------------ | ------------------------------------------------------------------------ | ------ |
| Toast Notifications | UX       | Non-intrusive notifications (Sonner)                   | [src/components/](src/components/)                                       | Active |
| Loading Skeletons   | UX       | Placeholder skeletons for better perceived performance | [src/components/ProductSkeleton.tsx](src/components/ProductSkeleton.tsx) | Active |
| Error Boundaries    | UX       | Graceful error handling with fallback UI               | [src/components/ErrorBoundary.tsx](src/components/ErrorBoundary.tsx)     | Active |
| Empty States        | UX       | Informative empty state components                     | [src/components/EmptyState.tsx](src/components/EmptyState.tsx)           | Active |
| Animations          | UX       | Smooth micro-interactions (Framer Motion)              | [src/components/](src/components/)                                       | Active |
| Carousels           | UX       | Product carousels with Embla                           | [src/components/](src/components/)                                       | Active |
| Theme Toggle        | UX       | Dark/light mode switcher                               | [src/components/ThemeToggle.tsx](src/components/ThemeToggle.tsx)         | Active |
| Mobile Navigation   | UX       | Responsive mobile bottom nav                           | [src/components/MobileBottomNav.tsx](src/components/MobileBottomNav.tsx) | Active |
| Responsive Design   | UX       | Mobile-first responsive layouts                        | Throughout components                                                    | Active |

### Real-time Features

| Feature Name              | Category  | Description                             | Location                                                                     | Status |
| ------------------------- | --------- | --------------------------------------- | ---------------------------------------------------------------------------- | ------ |
| Real-time Order Updates   | Real-time | Live order status via Supabase Realtime | [src/hooks/useOrderNotifications.ts](src/hooks/useOrderNotifications.ts)     | Active |
| Real-time Inventory       | Real-time | Live stock level updates                | [src/hooks/useRealtimeInventory.ts](src/hooks/useRealtimeInventory.ts)       | Active |
| Viewing Indicator         | Real-time | Show how many users viewing a product   | [src/components/ViewingIndicator.tsx](src/components/ViewingIndicator.tsx)   | Active |
| Realtime Status Indicator | Real-time | Visual connection status indicator      | [src/components/RealtimeIndicator.tsx](src/components/RealtimeIndicator.tsx) | Active |

---

## Backend Services

### Database & ORM

| Feature Name        | Category | Description                       | Location                                     | Status |
| ------------------- | -------- | --------------------------------- | -------------------------------------------- | ------ |
| PostgreSQL 17.6     | Database | Primary relational database       | Supabase hosted                              | Active |
| Supabase            | Backend  | Backend-as-a-Service platform     | supabase.co                                  | Active |
| Database Migrations | Database | Version-controlled schema changes | [supabase/migrations/](supabase/migrations/) | Active |
| Audit Logging       | Database | Track admin actions in audit logs | [supabase/migrations/](supabase/migrations/) | Active |

### Edge Functions

| Feature Name             | Category | Description                           | Location                                   | Status |
| ------------------------ | -------- | ------------------------------------- | ------------------------------------------ | ------ |
| Deno Runtime             | Backend  | TypeScript serverless functions       | [supabase/functions/](supabase/functions/) | Active |
| Authentication Functions | Backend  | 11+ auth-related edge functions       | [supabase/functions/](supabase/functions/) | Active |
| Payment Functions        | Backend  | 3 Stripe payment processing functions | [supabase/functions/](supabase/functions/) | Active |
| Email Functions          | Backend  | 8 email sending edge functions        | [supabase/functions/](supabase/functions/) | Active |
| Admin Functions          | Backend  | 7 admin operation functions           | [supabase/functions/](supabase/functions/) | Active |
| Product Functions        | Backend  | 2 product retrieval functions         | [supabase/functions/](supabase/functions/) | Active |

### Database Functions (PL/pgSQL)

| Feature Name             | Category | Description                                  | Location                                     | Status |
| ------------------------ | -------- | -------------------------------------------- | -------------------------------------------- | ------ |
| apply_discount_code      | Database | Atomically apply and validate discount codes | [supabase/migrations/](supabase/migrations/) | Active |
| atomic_inventory_update  | Database | Lock-based atomic stock updates              | [supabase/migrations/](supabase/migrations/) | Active |
| check_stock_availability | Database | Verify available stock before purchase       | [supabase/migrations/](supabase/migrations/) | Active |
| check_login_rate_limit   | Database | Rate limit login attempts                    | [supabase/migrations/](supabase/migrations/) | Active |

### Data Models

| Feature Name          | Category | Description                               | Location                                     | Status |
| --------------------- | -------- | ----------------------------------------- | -------------------------------------------- | ------ |
| Products Table        | Database | Product catalog with pricing and metadata | [supabase/migrations/](supabase/migrations/) | Active |
| Orders Table          | Database | Customer orders with status tracking      | [supabase/migrations/](supabase/migrations/) | Active |
| Users Table           | Database | Customer profiles and accounts            | [supabase/migrations/](supabase/migrations/) | Active |
| Reviews Table         | Database | Product reviews with moderation           | [supabase/migrations/](supabase/migrations/) | Active |
| Inventory Table       | Database | Stock levels and audit trail              | [supabase/migrations/](supabase/migrations/) | Active |
| Discount Codes Table  | Database | Promo code management                     | [supabase/migrations/](supabase/migrations/) | Active |
| Blog Posts Table      | Database | Blog articles and metadata                | [supabase/migrations/](supabase/migrations/) | Active |
| Employee Roles Table  | Database | Employee role assignments                 | [supabase/migrations/](supabase/migrations/) | Active |
| 30+ Additional Tables | Database | FAQs, jobs, ads, emails, etc.             | [supabase/migrations/](supabase/migrations/) | Active |

### Deployment & Hosting

| Feature Name           | Category | Description                                   | Location                   | Status |
| ---------------------- | -------- | --------------------------------------------- | -------------------------- | ------ |
| Vercel Deployment      | Hosting  | Frontend SPA deployment                       | vercel.com                 | Active |
| Environment Management | Hosting  | Environment variables across dev/preview/prod | vercel.json                | Active |
| SPA Rewrite Rules      | Hosting  | Client-side routing support                   | [vercel.json](vercel.json) | Active |

---

## Summary Statistics

| Metric                       | Count   |
| ---------------------------- | ------- |
| **Customer-Facing Features** | 68      |
| **Authentication Features**  | 9       |
| **Admin Features**           | 52      |
| **Employee Features**        | 5       |
| **Content Features**         | 11      |
| **Integration Features**     | 28      |
| **Technical Features**       | 42      |
| **Backend Services**         | 22      |
| **Total Features**           | **237** |

| Component              | Count |
| ---------------------- | ----- |
| React Components       | 100+  |
| Custom Hooks           | 27    |
| Pages                  | 50+   |
| Edge Functions         | 35+   |
| Database Tables        | 30+   |
| User Roles             | 8     |
| Supported Auth Methods | 3     |

---

**Generated:** May 19, 2026 by Senior Codebase Auditor  
**Last Updated:** May 19, 2026
