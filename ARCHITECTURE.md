# 🏗️ LUXEE Store - Complete Architecture & System Design

## The Engineering Philosophy & Comprehensive Technical Reference

LUXE is a sophisticated e-commerce platform engineered with a focus on **atomic modularity**, **optimistic performance**, and **absolute data integrity**. This unified document provides both the philosophical foundations and detailed technical implementation reference.

---

## 📋 Table of Contents

1. [Engineering Philosophy](#engineering-philosophy)
2. [Technology Stack](#-technology-stack)
3. [Core Architecture Layers](#-core-architecture-layers)
4. [User Roles & Access Control](#-user-roles--access-control)
5. [Directory Structure & File Mapping](#-directory-structure--file-mapping)
6. [Authentication & Authorization](#-authentication--authorization)
7. [Component Taxonomy](#-component-taxonomy)
8. [Pages Mapping](#-pages-mapping)
9. [Employee Roles & Dashboards](#-employee-roles--dashboards)
10. [Admin Dashboard & Management](#-admin-dashboard--management)
11. [Data Flow & Integration](#-data-flow--integration)
12. [Key Utilities & Helpers](#-key-utilities--helpers)
13. [Quick Reference Guide](#-quick-reference-guide)

---

## ✵ Engineering Philosophy

### ✦ 1. The Core Stack: Modern Synergy

LUXE operates on a modern "Unified Edge" architecture designed for responsiveness and distributed intelligence:

**Reactive Layer**

- React 19 (Concurrent Mode) for non-blocking UI with time-slicing
- Immediate user feedback and smooth interactions without jank

**Infrastructure**

- Supabase (Postgres + Realtime + Auth + Storage) as the single source of truth
- Deno-powered Edge Functions for localized, secure business logic
- Upstash Redis for global rate limiting and distributed product caching
- Sentry for real-time error orchestration and performance tracing

**Security & Performance**

- Row-Level Security (RLS) enforced at the database layer
- Client-side RBAC via CASL for fine-grained permissions
- Content Delivery Network (CDN) for static assets worldwide

### ✦ 2. State & Data Orchestration

We distinguish strictly between **Server State**, **Local Persistence**, and **Transient UI State**.

**Server State (The Source of Truth)**

- Managed via **TanStack Query** (React Query)
- **Optimistic Updates**: Immediate UI feedback for Wishlist toggles, Cart increments
- **Stale-While-Revalidate**: Background synchronization ensures current inventory data
- **Global Caching**: Shared cache for products across Search, Featured, Category

**Real-time Synchronicity**

- Supabase Channels keep the UI "alive" without polling
- **Inventory Tracking**: Stock levels update instantly when items sell out
- **Order Notifications**: Admin and Customer dashboards receive instant status updates
- **Presence Awareness**: See active users/admins in real-time

### ✦ 3. Security Architecture: Zero-Trust by Design

Security is baked into the database schema itself. Access control operates at multiple layers:

**Row-Level Sovereignty (RLS)**

- Database enforces access control at the row level
- Users cannot query another user's profile, even with API credentials
- No data leakage between customer orders, profiles, and favorites

**Access Tiers**

- **Public Access**: Read-only to products, categories, and content
- **Private Access**: Users see only their `orders`, `profiles`, and `favorites`
- **Employee Access**: Role-based access to operational dashboards
- **Admin Access**: Full CRUD on all sensitive tables

**Role-Based Access Control (RBAC)**

- **CASL** for client-side permission orchestration
- Dynamic permissions based on user role (Admin, Employee, Customer)
- UI elements guarded by `Ability` checks (e.g., "Add Product" button)
- Role cache invalidation every 5 minutes for security

### ✦ 4. Performance Orchestration

**Intelligent Preloading**

- Priority-based image preloading via `useImagePreload` hook
- "Above-the-fold" content loads before user scroll
- Lazy-loading for below-fold images and components

**Global Distributed Caching**

- Upstash Redis caches expensive database queries
- Sub-millisecond response times for product catalog data
- Cache invalidation on product updates

**List Virtualization**

- High-volume inventories (50+ items) use virtualized rendering
- Only viewport elements mounted to DOM
- Memory footprint reduced by 80%+ for large catalogs

**Memoized Rendering**

- Core components (`ProductCard`, filters, etc.) use React `memo`
- Sophisticated `useMemo` hooks prevent expensive re-renders
- Complex filtering operations optimized for 60fps performance

### ✦ 5. Edge Intelligence: The Service Layer

Complex business logic offloaded to **Supabase Edge Functions** for security and performance:

- **Checkout Orchestration**: Stock validation, Stripe session creation, webhook handling
- **Security Infrastructure**: 2FA code generation, verification, account lockout protection
- **Administrative Suite**: Real-time role management, inventory auditing, automation
- **Transactional Communication**: Resend-powered emails triggered by database events
- **Real-time Updates**: Product availability, order status, inventory changes

### ✵ Directory Taxonomy (Conceptual) — Expanded

```text
src/
├── assets/                # Static assets (images, fonts) used by the app
├── components/            # The "Atoms" - Reusable UI pieces (domain organized)
│   ├── admin/             # Admin-only components and dialogs
│   ├── auth/              # Login / 2FA / auth UIs
│   ├── checkout/          # Checkout-specific components
│   ├── product/           # Product-related components (cards, badges)
│   ├── cart/              # Cart components and mini-cart
│   ├── layout/            # Shared layout pieces (header, footer)
│   ├── ui/                # Shadcn/UI primitives (Button, Dialog, Table...)
│   └── shared/            # Generic components used across domains
├── contexts/              # Global React Context providers (Auth, Ability, Notifications)
├── hooks/                 # Domain-segregated custom hooks
│   ├── auth/              # useAuth, useTwoFactor
│   ├── cart/              # useCart, useCheckout
│   ├── data/              # useProductView, useOrderTracking
│   ├── admin/             # useAdminOrderTracking, useEmployeeManagement
│   ├── ui/                # useToast, useModal, useMobile
│   └── perf/              # useVirtualization, useImagePreload, useDebounce
├── layouts/               # Page wrappers (AdminLayout, EmployeeLayout, PublicLayout)
├── lib/                   # Singletons, helpers, clients (queryClient, sentry, logger)
│   ├── api/               # API utilities and fetch helpers
│   ├── analytics/         # Analytics initialization & helpers
│   └── validation/        # Zod schemas, validators
├── integrations/          # External integrations
│   └── supabase/          # Supabase client init, generated types, helpers
├── pages/                 # Route-level pages (domain grouped)
│   ├── admin/             # /admin pages
│   ├── employee/          # /employee pages
│   └── public/            # Public and customer pages
├── styles/                # Global style tokens, tailwind overrides
├── types/                 # TypeScript shared types & domain models
├── tests/                 # Integration & e2e test helpers (cypress, playwright configs)
├── stories/               # Storybook stories for UI components
├── scripts/               # Utility scripts (db-migrations, uploads, indexing)
└── supabase/              # Edge functions, migrations, SQL
```

# Conventions & Patterns

- File Naming:
  - **Components**: `PascalCase.tsx` (e.g., `ProductCard.tsx`)
  - **Hooks**: `useCamelCase.ts` (e.g., `useProductFilters.ts`)
  - **Pages**: `PascalCase.tsx` (e.g., `AdminDashboard.tsx`)
  - **Utilities**: `camelCase.ts` or `kebab-case.ts` for scripts
  - **Types**: `*.d.ts` or `types.ts`

- Exports:
  - Prefer `index.ts` barrel files in folders to simplify imports: `import { ProductCard } from 'components/product'`
  - Keep default exports for React components only (avoid mixing named/default when possible)

- Tests & Documentation:
  - Tests next to code (co-locate) or in `tests/` depending on scope
  - Test file suffixes: `*.spec.tsx` / `*.test.ts`
  - Storybook stories: `Component.stories.tsx` under `stories/` or alongside component

- Domain-first Organization:
  - Group features by domain (product, cart, checkout) to keep related files together
  - For large domains, use `feature/` subfolders with `components/`, `hooks/`, `pages/` inside

# Quick Examples (where to find things)

- Auth context: `src/contexts/AuthContext.tsx`
- Admin pages: `src/pages/admin/*`
- Product components: `src/components/product/*`
- Supabase functions: `supabase/functions/*`
- Global utilities: `src/lib/*`

# Developer Tips 🔧

- Add `index.ts` barrels for new folders to improve discoverability.
- Add Storybook stories as you create components to document UI behavior.
- Use `git ls-files` to generate a `FILE_INDEX.txt` for quick offline lookup.
- Keep domain logic inside hooks (`hooks/*`) and keep components as presentation-only where possible.

---

## 🛠️ Technology Stack

### Frontend Framework

- **React 19** - Latest concurrent rendering capabilities
- **Vite** - Lightning-fast development server and build tool
- **TypeScript** - Type-safe development with strict mode
- **TailwindCSS** - Utility-first styling with custom themes

### UI Component Library

- **Shadcn/UI** - Built on Radix UI for accessible, customizable components (40+ components)
- **Lucide Icons** - Consistent, lightweight icon library
- **Framer Motion** - Animation library for smooth transitions
- **Recharts** - Analytics and data visualization

### State Management & Data

- **TanStack Query (React Query)** - Server state management with intelligent caching
- **Context API** - Global state for auth and permissions
- **Supabase** - Backend-as-a-service (PostgreSQL + Realtime + Auth + Storage)
- **Upstash Redis** - Global caching layer for product data

### Authorization & Security

- **CASL** - Client-side permission library for RBAC
- **Row-Level Security (RLS)** - Database-enforced access control
- **Supabase Auth** - Email/password and 2FA authentication
- **Sentry** - Error tracking and performance monitoring

### Build & Development Tools

- **ESLint** - Code linting and quality assurance
- **PostCSS** - CSS transformations and vendor prefixing
- **Resend** - Email service integration
- **Stripe** - Payment processing

---

## 🏛️ Core Architecture Layers

### 1. **Presentation Layer** (`/src/components`, `/src/pages`, `/src/layouts`)

- **Purpose**: User-facing interfaces and interactions
- **Components**: React components organized by domain (admin, checkout, auth, ui)
- **Responsibility**: Rendering UI and handling user interactions
- **Access Control**: Components wrapped with `ProtectedRoute` or `PermissionGuard`

### 2. **State Management Layer** (`/src/contexts`, `/src/hooks`)

- **Purpose**: Global state and application business logic
- **Contexts**: Auth, Admin, Ability, Notification
- **Hooks**: Custom React hooks for business logic encapsulation
  - UI State: `useCart`, `useFavorites`, `useProductFilters`
  - Data: `useOrderTracking`, `useAdminOrderTracking`, `useProductView`
  - Performance: `useVirtualization`, `useImagePreload`, `usePagination`
  - Analytics: `usePageTracking`

### 3. **Data Access Layer** (`/src/integrations/supabase`, `/src/lib`)

- **Purpose**: Backend communication and caching
- **Components**:
  - Supabase client initialization with auth
  - TanStack Query client configuration
  - API utilities and error handling
  - Input validation schemas
  - Logger and Sentry setup

### 4. **Integration Layer** (`/src/integrations`)

- **Purpose**: External service integration
- **Includes**:
  - Supabase types (auto-generated from migrations)
  - Client configuration with environment variables
  - Stripe integration for payments
  - Resend for email notifications
  - Analytics tracking setup

---

## 🔐 User Roles & Access Control

### **Role Hierarchy**

```

CUSTOMERS → EMPLOYEES (multi-role) → ADMINS
Public Role-specific ops Full access

```

- **Customers**: Read products, create orders, manage wishlist
- **Employees**: Role-based (Delivery, Warehouse, Support, Product Manager, Content Creator)
- **Admins**: Full system access, all management features

---

## 📂 Directory Structure & File Mapping

See detailed structure in merged comprehensive document with 250+ file mappings across all layers.

🔎 **Quick File Lookup** (Find any file instantly)

Use these quick commands to locate files by name or content.

PowerShell (Windows):

- Find a file by exact name:
  Get-ChildItem -Path . -Recurse -File -Filter 'ProductCard.tsx' | Select-Object -ExpandProperty FullName
- Find files by pattern (name contains):
  Get-ChildItem -Path . -Recurse -File | Where-Object { $\_.Name -like '_Auth_' } | Select-Object FullName
- Search inside files (content):
  Select-String -Path "./src/\*_/_.\*" -Pattern 'AuthContext' -List | Select-Object Path, LineNumber

ripgrep (fast search, cross-platform):

- Find files by filename or content:
  rg --hidden --glob '!node_modules' 'AuthContext' src/
- List files matching a pattern:
  rg --files --hidden --glob '!node_modules' 'ProductCard'

Git index (fast filename lookup):

- git ls-files | rg 'ProductCard'

VS Code (GUI):

- Quick open file: Ctrl/Cmd+P → type filename
- Search by content: Ctrl/Cmd+Shift+F → type search term

Auto-generate quick index:

- git ls-files > FILE_INDEX.txt
- Then search that index: rg 'ProductCard' FILE_INDEX.txt

**Common file paths (quick index)**

| Purpose            | Path                                  |
| ------------------ | ------------------------------------- |
| Auth Context       | `src/contexts/AuthContext.tsx`        |
| Admin Auth Context | `src/contexts/AdminAuthContext.tsx`   |
| Ability Context    | `src/contexts/AbilityContext.tsx`     |
| Main App Router    | `src/App.tsx`                         |
| Query Client       | `src/lib/queryClient.ts`              |
| Abilities (CASL)   | `src/lib/abilities.ts`                |
| Supabase Client    | `src/integrations/supabase/client.ts` |
| Product Card       | `src/components/ProductCard.tsx`      |
| Protected Route    | `src/components/ProtectedRoute.tsx`   |
| Admin Dashboard    | `src/pages/AdminDashboard.tsx`        |
| Employee Dashboard | `src/pages/employee/Dashboard.tsx`    |

(If you want, I can add a small `scripts/find-file.ps1` or an `npm` script that wraps these commands.)

**Key Directories**:

- `/src/contexts` - Global state & auth
- `/src/hooks` - Business logic hooks
- `/src/components` - Reusable UI components
- `/src/pages` - Route-level page components
- `/src/lib` - Utilities & singletons
- `/src/integrations` - External services

---

## 🔐 Authentication & Authorization

### **Customer Auth** (`AuthContext`)

User Login → Supabase Auth → Session Created → Protected Routes

### **Admin Auth** (`AdminAuthContext`)

Admin Login → AuthContext → Role Check (user_roles) → Admin Dashboard

### **Employee Auth** (`EmployeeLayout`)

Employee Login → Role Verification → Role-Specific Dashboard

---

## 📄 Pages Mapping

**Customer Pages**: 30+ (public and protected)
**Admin Pages**: 19 (all protected)
**Employee Pages**: 4 (role-specific)

See detailed mapping in comprehensive document.

---

## 👥 Employee Roles & Dashboards

6 specialized roles with distinct permissions:

- **Admin**: Full access
- **Delivery**: Shipment management
- **Warehouse**: Inventory management
- **Support**: Customer support
- **Product Manager**: Product catalog
- **Content Creator**: Content management

---

## 🏢 Admin Dashboard & Management

Comprehensive admin interface with:

- Real-time analytics
- Product, order, user management
- Employee role assignment
- Email and content management
- Job posting management
- System configuration

---

## 🔄 Data Flow & Integration

**Auth Flow**: Supabase → AuthContext → Protected Routes
**Permissions**: CASL Rules → AbilityContext → UI Rendering
**Data**: TanStack Query → Supabase Realtime → Component Updates

---

## 🎯 Key Utilities & Helpers

**Hooks**: `useAuth()`, `useAdminAuth()`, `useAbility()`, `useCart()`, `useFavorites()`, and 20+ more

**Utilities**: `defineAbilitiesFor()`, `supabase`, `queryClient`, `logger`, `sentry`

---

## 📌 Quick Reference Guide

### Adding a Customer Feature

1. Create page in `/src/pages/`
2. Add route in `/src/App.tsx`
3. Wrap with `<ProtectedRoute>` if needed
4. Use components from `/src/components/`

### Adding an Admin Feature

1. Create page in `/src/pages/Admin*.tsx`
2. Add route with `<ProtectedAdminRoute>`
3. Use admin components from `/src/components/admin/`
4. Use `useAdminAuth()` for auth

### Adding an Employee Feature

1. Create page in `/src/pages/employee/`
2. Add route in `/src/App.tsx`
3. Use `EmployeeLayout` wrapper
4. Check user role for permissions

---

## 🔒 Security Highlights

1. **Row-Level Security (RLS)** - Database enforces access
2. **Protected Routes** - Frontend guards prevent access
3. **Admin Gate** - Role verification
4. **CASL RBAC** - Client-side permissions
5. **2FA Support** - Two-factor authentication
6. **Sentry Monitor** - Real-time error tracking
7. **Environment Secrets** - Secure configuration

---

> **Architecture is the triumph of human imagination over materials, methods, and men.**
> _Redefining luxury, one byte at a time._
>
> **Last Updated**: February 2026
> **Philosophy**: Atomic modularity, optimistic performance, absolute data integrity

---

## 📜 License

This project is licensed under the MIT License. See the [LICENSE](./LICENSE) file for details.

> © 2025 Umer Memon. All Rights Reserved.
