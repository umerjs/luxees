# ✵ Architectural Sovereignty
### The Engineering Philosophy of LUXE

LUXE is engineered with a focus on atomic modularity, optimistic performance, and absolute data integrity. This document outlines the architectural patterns and decision-making frameworks that power the storefront.

---

## ✦ 1. The Core Stack: Modern Synergy

LUXE operates on a modern "Unified Edge" architecture:
*   **Reactive Layer**: React 19 (Concurrent Mode) for non-blocking UI.
*   **Infrastructure**: Supabase (Postgres + Realtime + Auth + Storage).
*   **Logic Layer**: Deno-powered Edge Functions for localized intelligence.
*   **Protection & Cache**: Upstash Redis for global rate limiting and product caching.
*   **Observability**: Sentry for real-time error orchestration and performance tracing.

---

## ✦ 2. State & Data Orchestration

We distinguish strictly between **Server State**, **Local Persistence**, and **Transient UI State**.

### Server State (The Source of Truth)
Managed via **TanStack Query**.
*   **Optimistic Updates**: Immediate UI feedback for actions like Wishlist toggling or Cart increments.
*   **Stale-While-Revalidate**: Background synchronization ensures the user always sees current inventory without manual refreshes.
*   **Global Caching**: Shared cache for products across different views (Search, Featured, Category).

### Real-time Synchronicity
Utilizing Supabase Channels to keep the UI "alive" without polling:
*   **Inventory Tracking**: Stocks update in real-time if an item sells out.
*   **Order Notifications**: Admin and Customer dashboards receive instant status updates.

---

## ✦ 3. Security Architecture: Zero-Trust by Design

Security is not an afterthought; it is baked into the database schema.

### Row-Level Sovereignty (RLS)
The database enforces access control at the row level. A user cannot query another user's profile, even if they have the API key.
*   **Public Access**: Read-only access to products and categories.
*   **Private Access**: Users only see their `orders`, `profiles`, and `favorites`.
*   **Admin Access**: Elevated roles allow CRUD operations on sensitive tables.

### Role-Based Access Control (RBAC)
We use **CASL** for client-side permission orchestration:
*   Dynamic permissions based on the logged-in user's role (Admin, Employee, Customer).
*   UI elements (e.g., "Add Product" button) are guarded by `Ability` checks.

---

## ✦ 4. Performance Orchestration

### Intelligent Preloading
We use a priority-based image preloading hook (`useImagePreload`) to ensure "above-the-fold" content is ready before the user scrolls.

### Global Distributed Caching
Leverages Upstash Redis to cache expensive database queries and provide sub-millisecond response times for product catalog data.

### List Virtualization
High-volume inventories (50+ items) automatically transition to **Virtualized Rendering**. Only elements currently in the viewport are mounted to the DOM, keeping memory footprint minimal.

### Memoized Rendering
Core UI components (like `ProductCard`) use React `memo` and sophisticated `useMemo` hooks to prevent expensive re-renders during complex filtering operations.

---

## ✦ 5. Edge Intelligence: The Service Layer

Complex business logic that requires security but must remain fast is offloaded to **Supabase Edge Functions**:
*   **Checkout Orchestration**: Validating stock levels before creating Stripe sessions and handling webhooks.
*   **Security Infrastructure**: Advanced 2FA code generation, verification, and account lockout protection.
*   **Administrative Suite**: Real-time role management, inventory auditing, and product lifecycle automation.
*   **Transactional Communication**: Resend-powered emails triggered by database events.

---

## ✵ Directory Taxonomy

```text
src/
├── integrations/   # The "Nexus" - Supabase client & generated types.
├── lib/            # The "Nucleus" - Singleton instances (QueryClient, Sentry, Logger).
├── hooks/          # The "Axons" - Reactive logic nodes decoupled from UI.
├── components/     # The "Atoms" - Modular, thematic UI primitives.
├── contexts/       # The "Synapse" - Global intent and authentication state.
└── pages/          # The "Projections" - Orchestrated thematic views.
```

---

> **Architecture is the triumph of human imagination over materials, methods, and men.**  
> *Redefining luxury, one byte at a time.*
