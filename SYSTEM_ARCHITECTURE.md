# 🏗️ LUXE Store - System Architecture Document

## Executive Overview

**LUXE** is a sophisticated e-commerce platform built with **React 19**, **Vite**, **Supabase**, and **TypeScript**. The system employs a **Role-Based Access Control (RBAC)** architecture with distinct user tiers: **Customers**, **Employees** (with multiple specialized roles), and **Admins**. This document provides a complete breakdown of the codebase structure, identifying which files serve which purpose and who can access them.

---

## 📋 Table of Contents

1. [Technology Stack](#technology-stack)
2. [Core Architecture Layers](#core-architecture-layers)
3. [User Roles & Access Control](#user-roles--access-control)
4. [Directory Structure & File Mapping](#directory-structure--file-mapping)
5. [Authentication & Authorization](#authentication--authorization)
6. [Component Taxonomy](#component-taxonomy)
7. [Pages Mapping](#pages-mapping)
8. [Employee Roles & Dashboards](#employee-roles--dashboards)
9. [Admin Dashboard & Management](#admin-dashboard--management)
10. [Data Flow & Integration](#data-flow--integration)

---

## 🛠️ Technology Stack

### Frontend Framework
- **React 19** - Latest concurrent rendering capabilities
- **Vite** - Lightning-fast development server and build tool
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first styling

### UI Component Library
- **Shadcn/UI** - Built on Radix UI for accessible, customizable components
- **Lucide Icons** - Consistent icon library
- **Framer Motion** - Animation library for smooth transitions

### State Management & Data
- **TanStack Query (React Query)** - Server state management with caching
- **Context API** - Global state for auth and permissions (AuthContext, AdminAuthContext)
- **Supabase** - Backend-as-a-service (PostgreSQL + Realtime + Auth)
- **Upstash Redis** - Global caching layer for product data

### Authorization & Security
- **CASL** - Client-side permission library for RBAC
- **Row-Level Security (RLS)** - Database-enforced access control
- **Supabase Auth** - Email/password and 2FA authentication
- **Sentry** - Error tracking and performance monitoring

### Build & Development Tools
- **ESLint** - Code linting
- **PostCSS** - CSS transformations
- **Resend** - Email service integration

---

## 🏛️ Core Architecture Layers

### 1. **Presentation Layer** (`/src/components`, `/src/pages`, `/src/layouts`)
- **Purpose**: User-facing interfaces
- **Components**: React components organized by domain
- **Responsibility**: Rendering UI and handling user interactions

### 2. **State Management Layer** (`/src/contexts`, `/src/hooks`)
- **Purpose**: Global state and application logic
- **Contexts**:
  - `AuthContext` - Customer authentication state
  - `AdminAuthContext` - Admin authentication state
  - `AbilityContext` - Permission/capability definitions
- **Hooks**: Custom React hooks for business logic encapsulation

### 3. **Data Access Layer** (`/src/integrations/supabase`, `/src/lib`)
- **Purpose**: Backend communication and caching
- **Components**:
  - Supabase client initialization
  - Query client configuration
  - API utilities and validators

### 4. **Integration Layer** (`/src/integrations`)
- **Purpose**: External service integration
- **Includes**: Supabase types, client configuration, edge functions

---

## 🔐 User Roles & Access Control

### **Role Hierarchy**

```
┌─────────────────────────────────────────────────────────────┐
│                        CUSTOMERS (Public Users)               │
│  • Read products, collections, discounts                      │
│  • Create orders, reviews                                     │
│  • Manage personal orders and reviews (RLS enforced)          │
│  • Profile management, wishlist, cart                         │
└─────────────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────────────┐
│                      EMPLOYEES (Staff)                        │
│  Can be assigned multiple specialized roles:                 │
│  ├─ ADMIN: Full system access, manage all operations        │
│  ├─ DELIVERY: Manage shipments, update order status         │
│  ├─ WAREHOUSE: Manage inventory and stock levels            │
│  ├─ SUPPORT: Handle customer support tickets                │
│  ├─ PRODUCT_MANAGER: Manage products, collections           │
│  └─ CONTENT_CREATOR: Manage content and descriptions        │
│                                                              │
│  Access: `/employee` dashboard (role-specific)              │
└─────────────────────────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────────────────────────┐
│                      ADMINS (Super Users)                     │
│  • Full system access (can 'manage' 'all' resources)         │
│  • Access to all admin dashboards and features              │
│  • User and employee management                              │
│  • System configuration and settings                         │
│  • Access: `/admin` dashboard                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 📂 Directory Structure & File Mapping

### **Root Configuration Files**
```
/
├── package.json              → Dependencies and scripts
├── tsconfig.json             → TypeScript configuration
├── vite.config.ts            → Vite bundler configuration
├── tailwind.config.ts        → TailwindCSS configuration
├── eslint.config.js          → Code linting rules
├── postcss.config.mjs        → CSS processing pipeline
├── vite-env.d.ts             → Type declarations for Vite
├── vercel.json               → Deployment configuration
└── DEPLOYMENT.md             → Deployment guide
```

### **Source Code Structure**

#### `/src` - Application Source
```
src/
├── main.tsx                  → Entry point, provider setup
├── App.tsx                   → Router configuration (ALL routes defined here)
├── index.css                 → Global styles
├── vite-env.d.ts            → Type definitions
│
├── contexts/                 → Global state management
│   ├── AuthContext.tsx       → Customer authentication (Session, User, signOut)
│   ├── AdminAuthContext.tsx  → Admin authentication & authorization
│   └── AbilityContext.tsx    → CASL permission definitions
│
├── hooks/                    → Custom React hooks (Business logic)
│   ├── useAuth.ts           → Access AuthContext (customers)
│   ├── useAdminAuth.ts      → Access AdminAuthContext (admins)
│   ├── useAbility.ts        → Access permission system
│   ├── useCart.ts           → Shopping cart state
│   ├── useFavorites.ts      → Wishlist management
│   ├── usePageTracking.ts   → Analytics tracking
│   ├── useOrderTracking.ts  → Customer order tracking
│   ├── useAdminOrderTracking.ts → Admin order management
│   ├── useProductFilters.ts → Product filtering logic
│   ├── useVirtualization.ts → Large list rendering optimization
│   ├── useImagePreload.ts   → Image optimization
│   ├── usePagination.ts     → Pagination logic
│   └── [others]             → Specialized hooks
│
├── layouts/                  → Page layout wrappers
│   ├── AdminLayout.tsx       → Admin dashboard layout (sidebar, navigation)
│   └── EmployeeLayout.tsx    → Employee dashboard layout (role-based)
│
├── components/               → Reusable UI components
│   ├── Navigation.tsx        → Main navbar (public)
│   ├── Footer.tsx            → Footer (public)
│   ├── ProductCard.tsx       → Product display component
│   ├── ProductFilters.tsx    → Filter controls
│   ├── Cart/                 → Shopping cart components
│   ├── ProtectedRoute.tsx    → Customer route protection
│   │
│   ├── admin/                → ADMIN-ONLY COMPONENTS
│   │   ├── ProtectedAdminRoute.tsx    → Admin route guard
│   │   ├── AdminNavigation.tsx        → Admin sidebar nav
│   │   ├── AdminCommandPalette.tsx    → Command palette for admins
│   │   ├── ProductDialog.tsx          → Product CRUD dialog
│   │   ├── DiscountCodeDialog.tsx     → Discount code management
│   │   ├── OrderDetailsDialog.tsx     → Order detail view
│   │   ├── PermissionGuard.tsx        → Permission checking component
│   │   └── settings/                  → Admin settings components
│   │
│   ├── auth/                 → Authentication components
│   │   └── Login2FAView.tsx  → Two-factor authentication UI
│   │
│   ├── checkout/             → Checkout flow components
│   │   ├── ContactInformation.tsx
│   │   ├── ShippingAddress.tsx
│   │   ├── DeliveryMethod.tsx
│   │   ├── PaymentMethod.tsx
│   │   └── OrderSummary.tsx
│   │
│   ├── ui/                   → Shadcn/UI primitives (40+ components)
│   │   ├── button.tsx, card.tsx, dialog.tsx, etc.
│   │   └── [Accessible, styled UI components]
│   │
│   ├── [Customer-facing components]
│   │   ├── ProductCard.tsx, ProductSkeleton.tsx
│   │   ├── ReviewsList.tsx, ReviewForm.tsx
│   │   ├── CartSummary.tsx, StickyAddToCart.tsx
│   │   └── [And many more...]
│
├── pages/                    → Route-level page components
│   ├── Index.tsx             → Homepage
│   ├── Products.tsx          → Product listing (public)
│   ├── ProductDetail.tsx     → Individual product detail
│   ├── Cart.tsx              → Shopping cart page
│   ├── Checkout.tsx          → Checkout flow
│   ├── Auth.tsx              → Customer login/register
│   ├── Profile.tsx           → Customer profile (protected)
│   ├── Wishlist.tsx          → Customer wishlist (protected)
│   ├── OrderHistory.tsx      → Customer orders (protected)
│   ├── Returns.tsx           → Return management (protected)
│   ├── AccountSettings.tsx   → Profile settings (protected)
│   │
│   ├── Admin Pages (ALL protected with ProtectedAdminRoute)
│   │   ├── AdminAuth.tsx              → Admin login
│   │   ├── AdminDashboard.tsx         → Admin dashboard home
│   │   ├── AdminProducts.tsx          → Product management
│   │   ├── AdminCategories.tsx        → Category management
│   │   ├── AdminOrders.tsx            → Order management
│   │   ├── AdminDiscountCodes.tsx     → Discount code management
│   │   ├── AdminEmployees.tsx         → Staff management
│   │   ├── AdminUsers.tsx             → Customer management
│   │   ├── AdminReviews.tsx           → Review moderation
│   │   ├── AdminReturns.tsx           → Return management
│   │   ├── AdminAnalytics.tsx         → Analytics dashboard
│   │   ├── AdminAbandonedCarts.tsx    → Abandoned cart tracking
│   │   ├── AdminSale.tsx              → Sale configuration
│   │   ├── AdminAdvertisements.tsx    → Ad management
│   │   ├── AdminEmails.tsx            → Email management
│   │   ├── AdminEmailTemplates.tsx    → Email template editor
│   │   ├── AdminJobPostings.tsx       → Job posting management
│   │   ├── AdminJobApplications.tsx   → Application reviews
│   │   ├── AdminAccountSettings.tsx   → Admin account settings
│   │   └── AdminAuth.tsx              → Admin authentication
│   │
│   ├── employee/                      → EMPLOYEE-ONLY DASHBOARDS
│   │   ├── Dashboard.tsx              → Employee home (role-aware)
│   │   ├── DeliveryDashboard.tsx      → Delivery staff dashboard
│   │   ├── WarehouseDashboard.tsx     → Warehouse staff dashboard
│   │   └── SupportDashboard.tsx       → Support staff dashboard
│   │
│   ├── Public Pages
│   │   ├── About.tsx, FAQ.tsx, Contact.tsx
│   │   ├── Careers.tsx, Blog.tsx, BlogPost.tsx
│   │   ├── Terms.tsx, PrivacyPolicy.tsx
│   │   └── [Other informational pages]
│
├── lib/                      → Utility functions & singleton instances
│   ├── queryClient.ts        → TanStack Query client config
│   ├── abilities.ts          → CASL ability definitions (RBAC)
│   ├── logger.ts             → Logging utility
│   ├── sentry.ts             → Error tracking setup
│   ├── analytics.ts          → Analytics integration
│   ├── constants.ts          → App-wide constants
│   ├── utils.ts              → Utility functions
│   ├── storage.ts            → LocalStorage helpers
│   ├── validation/           → Input validation schemas
│   ├── api/                  → API client utilities
│   └── [Other utilities]
│
├── integrations/
│   └── supabase/
│       ├── client.ts         → Supabase client initialization
│       ├── types.ts          → Auto-generated Supabase types
│       └── types.ts.temp     → Backup types
│
├── types/                    → Global TypeScript type definitions
│
└── assets/                   → Images, fonts, static files

```

---

## 🔐 Authentication & Authorization

### **Authentication Flow**

#### **Customer Authentication** (`AuthContext`)
```
User Login
    ↓
Supabase Auth.signIn()
    ↓
Session Created
    ↓
AuthContext Updated (user, session, isAuthenticated)
    ↓
Protected Routes Check isAuthenticated
    ↓
Access Granted to: Cart, Checkout, Profile, Orders, Wishlist
```

**Files Involved**:
- [src/contexts/AuthContext.tsx](src/contexts/AuthContext.tsx) - Main auth state
- [src/pages/Auth.tsx](src/pages/Auth.tsx) - Login/Register UI
- [src/components/ProtectedRoute.tsx](src/components/ProtectedRoute.tsx) - Route protection
- [src/pages/Profile.tsx](src/pages/Profile.tsx) - Protected customer page

#### **Admin Authentication** (`AdminAuthContext`)
```
Admin User (with customer account)
    ↓
AuthContext Authenticated
    ↓
AdminAuthContext Checks user_roles table for 'admin' role
    ↓
isAdmin = true (cached for 5 minutes)
    ↓
ProtectedAdminRoute Grants Access to All Admin Pages
```

**Files Involved**:
- [src/contexts/AdminAuthContext.tsx](src/contexts/AdminAuthContext.tsx) - Admin auth with role verification
- [src/pages/AdminAuth.tsx](src/pages/AdminAuth.tsx) - Admin login portal
- [src/components/admin/ProtectedAdminRoute.tsx](src/components/admin/ProtectedAdminRoute.tsx) - Admin route protection
- [src/lib/abilities.ts](src/lib/abilities.ts) - Permission rules

#### **Employee Authentication** (`EmployeeLayout`)
```
Employee User (with customer account + employee role)
    ↓
AuthContext Authenticated
    ↓
EmployeeLayout Checks user_roles table for valid employee role
    ↓
Role Verified (admin, delivery, warehouse, support, etc.)
    ↓
EmployeeLayout Rendered with Role-Specific Navigation
    ↓
Employee Dashboard Loaded with Role-Specific Content
```

**Files Involved**:
- [src/layouts/EmployeeLayout.tsx](src/layouts/EmployeeLayout.tsx) - Employee layout with role routing
- [src/pages/employee/Dashboard.tsx](src/pages/employee/Dashboard.tsx) - Main employee dashboard
- [src/pages/employee/DeliveryDashboard.tsx](src/pages/employee/DeliveryDashboard.tsx)
- [src/pages/employee/WarehouseDashboard.tsx](src/pages/employee/WarehouseDashboard.tsx)
- [src/pages/employee/SupportDashboard.tsx](src/pages/employee/SupportDashboard.tsx)

---

## 🎨 Component Taxonomy

### **By Purpose**

#### **Public Components** (No auth required)
```
Navigation.tsx         → Main navbar
Footer.tsx            → Footer
ProductCard.tsx       → Product display
ProductBadge.tsx      → Product badges
StarRating.tsx        → Review ratings
SearchBar.tsx         → Product search
Breadcrumbs.tsx       → Navigation breadcrumbs
```

#### **Customer-Protected Components** (Login required)
```
CartSummary.tsx       → Shopping cart
WishlistIcon.tsx      → Favorite toggling
ProfileForm.tsx       → User profile editing
OrderTrackingBadge.tsx → Order status display
ReviewForm.tsx        → Product review submission
```

#### **Admin Components** (Admin only)
```
ProtectedAdminRoute.tsx      → Route guard
AdminNavigation.tsx          → Admin sidebar
AdminCommandPalette.tsx      → Quick action palette
ProductDialog.tsx            → Product CRUD
DiscountCodeDialog.tsx       → Discount management
OrderDetailsDialog.tsx       → Order detail view
PermissionGuard.tsx          → Permission wrapper
```

#### **Employee Components** (Employee role required)
```
EmployeeLayout.tsx           → Employee wrapper
DeliveryDashboard.tsx        → Delivery UI
WarehouseDashboard.tsx       → Warehouse UI
SupportDashboard.tsx         → Support UI
```

#### **UI Primitives** (Shadcn/UI - 40+ components)
```
Button, Input, Card, Dialog
Table, Tabs, Badge, Avatar
Form, Select, Checkbox, Radio
Accordion, Collapsible, Dropdown
And 25+ more reusable components
```

---

## 📄 Pages Mapping

### **Customer Pages** (Public/Protected)

| Page | Route | Protection | Purpose |
|------|-------|-----------|---------|
| Index | `/` | None | Homepage |
| Products | `/products` | None | Product catalog |
| ProductDetail | `/products/:id` | None | Product page |
| Cart | `/cart` | None | Shopping cart |
| Checkout | `/checkout` | None | Order checkout |
| Auth | `/auth` | None | Login/Register |
| ForgotPassword | `/forgot-password` | None | Password reset |
| Profile | `/profile` | **Protected** | Customer profile |
| Wishlist | `/wishlist` | **Protected** | Saved items |
| OrderHistory | `/orders` | **Protected** | Purchase history |
| Returns | `/returns` | **Protected** | Return management |
| AccountSettings | `/account-settings` | **Protected** | Settings |
| TrackOrder | `/track-order` | None | Order tracking |
| OrderSuccess | `/order-success` | None | Post-checkout |
| AddressOnboarding | `/complete-profile` | **Protected** | Address setup |
| Search | `/search` | None | Product search |
| NewArrivals | `/new-arrivals` | None | New items |
| Sale | `/sale` | None | Sale items |
| AboutUs | `/about` | None | Company info |
| FAQ | `/faq` | None | FAQs |
| Careers | `/careers` | None | Job listings |
| Contact | `/contact` | None | Contact form |
| Blog | `/blog` | None | Blog listing |
| BlogPost | `/blog/:slug` | None | Blog article |
| Terms | `/terms` | None | Terms |
| PrivacyPolicy | `/privacy` | None | Privacy policy |
| ShippingInfo | `/shipping` | None | Shipping info |
| SizeGuide | `/size-guide` | None | Size guide |
| Unsubscribe | `/unsubscribe` | None | Newsletter unsubscribe |

### **Admin Pages** (All Protected with ProtectedAdminRoute)

| Page | Route | Component | Purpose |
|------|-------|-----------|---------|
| AdminAuth | `/admin/auth` | [src/pages/AdminAuth.tsx](src/pages/AdminAuth.tsx) | Admin login |
| AdminDashboard | `/admin` or `/admin/dashboard` | [src/pages/AdminDashboard.tsx](src/pages/AdminDashboard.tsx) | Main dashboard with analytics |
| AdminProducts | `/admin/products` | [src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx) | Product CRUD operations |
| AdminCategories | `/admin/categories` | [src/pages/AdminCategories.tsx](src/pages/AdminCategories.tsx) | Category management |
| AdminOrders | `/admin/orders` | [src/pages/AdminOrders.tsx](src/pages/AdminOrders.tsx) | Order management |
| AdminDiscountCodes | `/admin/discount-codes` | [src/pages/AdminDiscountCodes.tsx](src/pages/AdminDiscountCodes.tsx) | Discount code CRUD |
| AdminEmployees | `/admin/employees` | [src/pages/AdminEmployees.tsx](src/pages/AdminEmployees.tsx) | Staff management & role assignment |
| AdminUsers | `/admin/users` or `/admin/customers` | [src/pages/AdminUsers.tsx](src/pages/AdminUsers.tsx) | Customer management |
| AdminReviews | `/admin/reviews` | [src/pages/AdminReviews.tsx](src/pages/AdminReviews.tsx) | Review moderation |
| AdminReturns | `/admin/returns` | [src/pages/AdminReturns.tsx](src/pages/AdminReturns.tsx) | Return management |
| AdminAnalytics | `/admin/analytics` | [src/pages/AdminAnalytics.tsx](src/pages/AdminAnalytics.tsx) | Analytics & reports |
| AdminAbandonedCarts | `/admin/abandoned-carts` | [src/pages/AdminAbandonedCarts.tsx](src/pages/AdminAbandonedCarts.tsx) | Cart recovery |
| AdminSale | `/admin/sale` | [src/pages/AdminSale.tsx](src/pages/AdminSale.tsx) | Sale configuration |
| AdminAdvertisements | `/admin/advertisements` | [src/pages/AdminAdvertisements.tsx](src/pages/AdminAdvertisements.tsx) | Ad management |
| AdminEmails | `/admin/emails` | [src/pages/AdminEmails.tsx](src/pages/AdminEmails.tsx) | Email management |
| AdminEmailTemplates | `/admin/email-templates` | [src/pages/AdminEmailTemplates.tsx](src/pages/AdminEmailTemplates.tsx) | Email template editor |
| AdminJobPostings | `/admin/job-postings` | [src/pages/AdminJobPostings.tsx](src/pages/AdminJobPostings.tsx) | Job posting management |
| AdminJobApplications | `/admin/job-applications` | [src/pages/AdminJobApplications.tsx](src/pages/AdminJobApplications.tsx) | Application reviews |
| AdminAccountSettings | `/admin/settings` | [src/pages/AdminAccountSettings.tsx](src/pages/AdminAccountSettings.tsx) | Admin account & 2FA |

---

## 👥 Employee Roles & Dashboards

### **Role Structure**

Employees are assigned roles through the `user_roles` table. A single user can hold only one operational role at a time, though admins can change roles.

#### **Admin Role**
- **Access Level**: Full system access
- **Permissions**: `can('manage', 'all')`
- **Dashboard**: Full Admin Dashboard at `/admin`
- **Capabilities**:
  - All product, order, user management
  - All analytics and reporting
  - All admin features
- **Route**: [src/pages/AdminDashboard.tsx](src/pages/AdminDashboard.tsx)

#### **Delivery Role**
- **Access Level**: Shipment & order status
- **Permissions**:
  ```
  can('manage', 'Shipment')
  can('read', 'Order')
  can('update', 'Order')  // Update status
  ```
- **Dashboard**: `/employee` → Delivery Dashboard
- **Key Features**:
  - View assigned deliveries/routes
  - Update delivery status
  - View order details
- **Route**: [src/pages/employee/DeliveryDashboard.tsx](src/pages/employee/DeliveryDashboard.tsx)

#### **Warehouse Role**
- **Access Level**: Inventory management
- **Permissions**:
  ```
  can('manage', 'Inventory')
  can('read', 'Product')
  can('update', 'Product')  // Update stock
  can('read', 'Order')
  ```
- **Dashboard**: `/employee` → Warehouse Dashboard
- **Key Features**:
  - Manage stock levels
  - View inventory
  - Process orders
- **Route**: [src/pages/employee/WarehouseDashboard.tsx](src/pages/employee/WarehouseDashboard.tsx)

#### **Support Role**
- **Access Level**: Customer support tickets
- **Permissions**:
  ```
  can('manage', 'Support')
  can('read', 'Order')
  can('read', 'User')
  can('update', 'Order')  // Handle refunds
  can('read', 'Product')
  ```
- **Dashboard**: `/employee` → Support Dashboard
- **Key Features**:
  - View support tickets
  - Handle refunds/cancellations
  - View customer data
- **Route**: [src/pages/employee/SupportDashboard.tsx](src/pages/employee/SupportDashboard.tsx)

#### **Product Manager Role**
- **Access Level**: Product catalog management
- **Permissions**:
  ```
  can('manage', 'Product')
  can('manage', 'Collection')
  can('manage', 'Discount')
  can('read', 'Order')
  can('read', 'Inventory')
  can('manage', 'Review')  // Moderate reviews
  ```
- **Dashboard**: `/employee` (role-specific variant)
- **Key Features**:
  - Product CRUD
  - Collection management
  - Discount codes
  - Review moderation

#### **Content Creator Role**
- **Access Level**: Content management
- **Permissions**:
  ```
  can('manage', 'Content')
  can('read', 'Product')
  can('read', 'Collection')
  can('update', 'Product')  // Update descriptions/images
  ```
- **Dashboard**: `/employee` (role-specific variant)
- **Key Features**:
  - Blog/content management
  - Product descriptions
  - Images & media

### **Employee Layout & Navigation**

**File**: [src/layouts/EmployeeLayout.tsx](src/layouts/EmployeeLayout.tsx)

Features:
- Role-based sidebar navigation (shows only relevant links)
- Mobile-responsive design
- Role verification on each visit
- Unauthorized access redirects to home
- Styled with gradient and modern UI

Navigation Items:
```
All Roles:
├── Dashboard → /employee
├── Logout

Delivery Role:
├── My Deliveries
├── Routes
└── Orders

Warehouse Role:
├── Inventory
├── Stock Management
└── Orders

Support Role:
├── Support Tickets
├── Customers
└── Returns

Product Manager/Content:
├── Products
├── Collections
└── Discounts
```

---

## 🏢 Admin Dashboard & Management

### **Admin Layout Structure**

**File**: [src/layouts/AdminLayout.tsx](src/layouts/AdminLayout.tsx)

Features:
- Collapsible sidebar (remembered in localStorage)
- Mobile-responsive with Sheet overlay
- Real-time pending orders badge
- Dark mode toggle
- Command palette for quick navigation
- Admin email display
- Smooth animations with Framer Motion

### **Admin Navigation**

**File**: [src/components/admin/AdminNavigation.tsx](src/components/admin/AdminNavigation.tsx)

Navigation Items:
```
Dashboard
├── Overview → /admin/dashboard
├── Analytics → /admin/analytics
└── Abandoned Carts → /admin/abandoned-carts

Management
├── Products → /admin/products
├── Categories → /admin/categories
├── Discounts → /admin/discount-codes
├── Orders → /admin/orders (with pending count badge)
└── Reviews → /admin/reviews

Users & Staff
├── Customers → /admin/users
├── Employees → /admin/employees
└── Job Applications → /admin/job-applications

Operations
├── Returns → /admin/returns
├── Shipments → (with real-time updates)
├── Emails → /admin/emails
├── Email Templates → /admin/email-templates
└── Advertisements → /admin/advertisements

Content & Jobs
├── Blog/Content
├── Job Postings → /admin/job-postings
└── Reviews → /admin/reviews

Configuration
├── Sales → /admin/sale
├── Settings → /admin/settings
└── Account → /admin/settings
```

### **Key Admin Components**

| Component | File | Purpose |
|-----------|------|---------|
| ProtectedAdminRoute | [src/components/admin/ProtectedAdminRoute.tsx](src/components/admin/ProtectedAdminRoute.tsx) | Gate all admin routes |
| AdminNavigation | [src/components/admin/AdminNavigation.tsx](src/components/admin/AdminNavigation.tsx) | Sidebar navigation |
| AdminCommandPalette | [src/components/admin/AdminCommandPalette.tsx](src/components/admin/AdminCommandPalette.tsx) | Quick command search (Cmd+K) |
| ProductDialog | [src/components/admin/ProductDialog.tsx](src/components/admin/ProductDialog.tsx) | Add/Edit products |
| DiscountCodeDialog | [src/components/admin/DiscountCodeDialog.tsx](src/components/admin/DiscountCodeDialog.tsx) | Add/Edit discounts |
| OrderDetailsDialog | [src/components/admin/OrderDetailsDialog.tsx](src/components/admin/OrderDetailsDialog.tsx) | View order details |
| PermissionGuard | [src/components/admin/PermissionGuard.tsx](src/components/admin/PermissionGuard.tsx) | Permission checking wrapper |
| BulkEmailTool | [src/components/admin/BulkEmailTool.tsx](src/components/admin/BulkEmailTool.tsx) | Send bulk emails |
| TableSkeleton | [src/components/admin/TableSkeleton.tsx](src/components/admin/TableSkeleton.tsx) | Loading skeleton |

### **Admin Features by Page**

#### **AdminEmployees** ([src/pages/AdminEmployees.tsx](src/pages/AdminEmployees.tsx))
- List all staff members
- Add new staff via email
- Assign/change employee roles
- Remove staff access
- Search and filter
- Role badges with colors

#### **AdminProducts** ([src/pages/AdminProducts.tsx](src/pages/AdminProducts.tsx))
- Product listing with CRUD
- Product dialog for add/edit
- Search, sort, and filter
- Stock level management
- Featured/new arrival flags
- Price and sale price management

#### **AdminOrders** ([src/pages/AdminOrders.tsx](src/pages/AdminOrders.tsx))
- Order list with status
- Order detail view
- Status updates
- Real-time order tracking
- Pending orders badge

#### **AdminAnalytics** ([src/pages/AdminAnalytics.tsx](src/pages/AdminAnalytics.tsx))
- Sales charts and metrics
- Revenue tracking
- Product performance
- Customer analytics
- Custom date ranges

---

## 🔄 Data Flow & Integration

### **Authentication Data Flow**

```
┌─────────────────────┐
│  Supabase Auth DB   │
│  (user, session)    │
└──────────┬──────────┘
           │
           ↓
┌──────────────────────────────┐
│  AuthContext.tsx             │
│  (manages user session)      │
└──────────┬───────────────────┘
           │
           ├─→ useAuth() hook
           │
           ├─→ ProtectedRoute wrapper
           │
           └─→ Other contexts (Admin, Ability)
                      │
                      ↓
            ┌──────────────────────┐
            │ AdminAuthContext     │
            │ (checks user_roles)  │
            └──────────┬───────────┘
                       │
                       ├─→ useAdminAuth() hook
                       │
                       └─→ ProtectedAdminRoute wrapper
```

### **Permission Authorization Flow**

```
┌──────────────────────┐
│  CASL Ability Rules  │ (defineAbilitiesFor)
│  in lib/abilities.ts │
└──────────┬───────────┘
           │
           ↓
┌──────────────────────────┐
│  AbilityContext.tsx      │
│  (provides ability obj)  │
└──────────┬───────────────┘
           │
           ├─→ useAbility() hook
           │
           └─→ <Can> component wrapper
                    │
                    ↓
        Renders UI based on:
        can('action', 'subject')
        e.g., can('manage', 'all')
```

### **Data Management with TanStack Query**

```
API Request
    │
    ├─→ queryClient.fetchQuery()
    │
    ├─→ useQuery() hook
    │   └─ Caches response
    │
    ├─→ useMutation() hook
    │   └─ Updates cache on success
    │
    └─→ Realtime Updates via Supabase Channels
        └─ Invalidates and refetches queries
```

### **Database Schema (Key Tables)**

```
supabase/migrations/

User Management:
├── auth.users             (Supabase Auth table)
└── public.user_roles      (Custom role assignment)
    ├── user_id
    ├── role (admin, delivery, warehouse, support, etc.)
    └── created_at

Products & Commerce:
├── public.products
│   ├── id, name, description
│   ├── price, sale_price
│   ├── category_id
│   ├── stock
│   └── image_url
├── public.categories
├── public.orders
├── public.order_items
├── public.discount_codes
└── public.reviews

Operations:
├── public.shipments
├── public.support_tickets
├── public.job_postings
└── public.job_applications
```

### **Edge Functions**

Located in `/supabase/functions/`:

```
manage-employee-role/
├── index.ts
└── Purpose: Update employee role (admin-only)

Other potential functions:
├── checkout/ (order creation)
├── email-notifications/ (event-triggered emails)
└── [other business logic]
```

---

## 🎯 Key Utilities & Helpers

### **Hooks for Developers**

| Hook | File | Purpose |
|------|------|---------|
| `useAuth()` | contexts/AuthContext | Get customer auth state |
| `useAdminAuth()` | contexts/AdminAuthContext | Get admin auth state |
| `useAbility()` | contexts/AbilityContext | Get permission object |
| `useCart()` | hooks/useCart | Manage shopping cart |
| `useFavorites()` | hooks/useFavorites | Manage wishlist |
| `useProductFilters()` | hooks/useProductFilters | Product filtering logic |
| `usePageTracking()` | hooks/usePageTracking | Analytics tracking |
| `useOrderTracking()` | hooks/useOrderTracking | Track customer orders |
| `useAdminOrderTracking()` | hooks/useAdminOrderTracking | Admin order tracking |
| `useVirtualization()` | hooks/useVirtualization | Large list rendering |
| `usePagination()` | hooks/usePagination | Pagination state |

### **Library Functions**

| Module | File | Purpose |
|--------|------|---------|
| `defineAbilitiesFor()` | lib/abilities.ts | Define CASL rules |
| `supabase` | integrations/supabase/client | DB client |
| `queryClient` | lib/queryClient | React Query instance |
| `logger` | lib/logger | Logging utility |
| `initSentry()` | lib/sentry | Error tracking |

---

## 📊 Summary Table: File → Purpose → Access

| File/Directory | Purpose | Access Level |
|---|---|---|
| `/src/contexts/AuthContext.tsx` | Customer authentication | Public → Protected Routes |
| `/src/contexts/AdminAuthContext.tsx` | Admin authentication | Admin Only |
| `/src/contexts/AbilityContext.tsx` | Permission definitions | All logged-in users |
| `/src/pages/Auth.tsx` | Customer login | Public |
| `/src/pages/AdminAuth.tsx` | Admin login | Public (for admins) |
| `/src/pages/Admin*.tsx` | Admin management pages | Admin Only |
| `/src/pages/employee/*.tsx` | Employee dashboards | Employees (role-specific) |
| `/src/components/admin/*` | Admin UI components | Admin Only |
| `/src/components/ProtectedRoute.tsx` | Customer route guard | Logged-in customers |
| `/src/layouts/AdminLayout.tsx` | Admin layout wrapper | Admin Only |
| `/src/layouts/EmployeeLayout.tsx` | Employee layout wrapper | Employees |
| `/src/lib/abilities.ts` | RBAC rules (CASL) | All users |
| `/src/integrations/supabase/` | Database client | Backend layer |
| `/src/components/ui/*` | UI primitives | All (public) |

---

## 🔒 Security Highlights

1. **Row-Level Security (RLS)** - Database enforces access control at row level
2. **Protected Routes** - Frontend route guards prevent unauthorized access
3. **Admin Gate** - `ProtectedAdminRoute` checks `isAdmin` flag
4. **CASL RBAC** - Client-side permission system for granular control
5. **2FA Support** - Two-factor authentication available for admin accounts
6. **Sentry Monitoring** - Real-time error tracking and alerting
7. **Environment Separation** - Supabase URL and keys in environment variables

---

## 📌 Quick Reference

### For Adding a Customer Feature
1. Create page in `/src/pages/`
2. Add route in `/src/App.tsx`
3. Wrap with `<ProtectedRoute>` if needed
4. Use components from `/src/components/`
5. Use hooks from `/src/hooks/` for state

### For Adding an Admin Feature
1. Create page in `/src/pages/Admin*.tsx`
2. Add route in `/src/App.tsx` with `<ProtectedAdminRoute>`
3. Import `AdminNavigation` into page
4. Use admin-specific components from `/src/components/admin/`
5. Use `useAdminAuth()` for auth checks

### For Adding an Employee Feature
1. Create page in `/src/pages/employee/`
2. Add route in `/src/App.tsx` under EmployeeLayout
3. Use `EmployeeLayout` wrapper
4. Check `user_roles` for role verification
5. Filter UI based on employee role

### For Adding a New Role
1. Add role to `defineAbilitiesFor()` in `/src/lib/abilities.ts`
2. Add role to `allowedRoles` in `/src/layouts/EmployeeLayout.tsx`
3. Create role-specific dashboard in `/src/pages/employee/`
4. Update admin Employee management UI in `/src/pages/AdminEmployees.tsx`
5. Update role configuration in role selection dropdowns

---

> **Last Updated**: February 2026  
> **Architecture Philosophy**: Atomic modularity, optimistic performance, absolute data integrity
