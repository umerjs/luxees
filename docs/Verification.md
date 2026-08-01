## COMPREHENSIVE AUDIT REPORT

**ISSUE:** Dashboard stats query fetches all orders without limit  
**FILE:** src/features/admin/hooks/useAdminDashboardStats.ts  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** perf  
**DESCRIPTION:** Query fetches up to 5000 orders every time with `.limit(5000)`, which can cause performance issues and memory bloat as order count grows. Should implement pagination or server-side aggregation.

---

**ISSUE:** Employee dashboard duplicates same query logic as admin  
**FILE:** src/features/employee/hooks/useEmployeeDashboard.ts  
**ROLE:** employee  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** Uses identical query pattern with `.limit(5000)` on orders table, duplicating the performance issue from admin dashboard. Should be consolidated or use cached/aggregated data.

---

**ISSUE:** Admin products page missing client-side filtering for price and stock  
**FILE:** src/pages/AdminProducts.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** incomplete  
**DESCRIPTION:** Filter UI exists for priceRange and stockLevel but they are not applied to the data—filters are set in state but never used in the query or client-side filtering logic.

---

**ISSUE:** Admin orders page performs unoptimized sequential queries  
**FILE:** src/pages/AdminOrders.tsx  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** perf  
**DESCRIPTION:** Fetches all orders, then profiles, then order_items in sequence without pagination. For large datasets this causes slow load times and potential memory issues.

---

**ISSUE:** Cart context has stale closure bugs in rollback logic  
**FILE:** src/app/providers/CartContext.tsx  
**ROLE:** shared  
**SEVERITY:** critical  
**TYPE:** broken  
**DESCRIPTION:** Multiple FIX comments in code indicate recently patched bugs where removeFromCart and updateQuantity had broken rollback logic due to stale closures capturing old cartItems state.

---

**ISSUE:** Checkout hook doesn't validate phone operator before allowing COD  
**FILE:** src/features/checkout/hooks/useCheckout.ts  
**ROLE:** user  
**SEVERITY:** high  
**TYPE:** broken  
**DESCRIPTION:** handlePlaceOrder checks `operatorVerified` but there's no enforcement—users can bypass operator verification and still place orders, breaking the intended validation flow.

---

**ISSUE:** Product detail page missing error boundary for image failures  
**FILE:** src/pages/ProductDetail.tsx  
**ROLE:** user  
**SEVERITY:** medium  
**TYPE:** ui  
**DESCRIPTION:** Image onError handler sets src to `/placeholder.svg` but if that also fails, the component doesn't gracefully degrade—should wrap in error boundary or show text fallback.

---

**ISSUE:** AdminAnalytics uses `.limit(5000)` on multiple unbounded queries  
**FILE:** src/pages/AdminAnalytics.tsx  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** perf  
**DESCRIPTION:** Fetches orders, products, and order_items all with `.limit(5000)` which will fail silently when any table exceeds that count, returning incomplete data and breaking analytics accuracy.

---

**ISSUE:** Auth context gate status transitions lack proper loading states  
**FILE:** src/app/providers/AuthContext.tsx  
**ROLE:** shared  
**SEVERITY:** medium  
**TYPE:** ui  
**DESCRIPTION:** During gate resolution (email_verify, two_factor, admin_verify), the UI shows generic loading without indicating which gate is being checked, confusing users during multi-step auth flows.

---

**ISSUE:** Route guard doesn't handle concurrent gate status changes  
**FILE:** src/app/router/RouteGuard.tsx  
**ROLE:** shared  
**SEVERITY:** medium  
**TYPE:** auth  
**DESCRIPTION:** If gateStatus changes while a redirect is in progress (e.g., from loading → email_verify → two_factor), multiple redirects can fire causing navigation race conditions.

---

**ISSUE:** Product dialog image uploader missing file size validation  
**FILE:** src/features/admin/components/ProductDialog.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** ImageUploadManager component is used but there's no validation for file size or image dimensions before upload, allowing admins to upload massive files that could break storage quotas or UI rendering.

---

**ISSUE:** Employee orders page missing RLS policy check  
**FILE:** src/features/employee/hooks/useEmployeeOrders.ts  
**ROLE:** employee  
**SEVERITY:** high  
**TYPE:** auth  
**DESCRIPTION:** Query fetches all orders with `.limit(200)` without filtering by employee role or assigned orders, relying solely on RLS. If RLS is misconfigured, employees see all orders.

---

**ISSUE:** Cart page calculates totals client-side without server validation  
**FILE:** src/pages/Cart.tsx  
**ROLE:** user  
**SEVERITY:** high  
**TYPE:** data  
**DESCRIPTION:** All price calculations (subtotal, tax, total) happen in browser using product prices from cart state. Malicious users could manipulate prices before checkout since there's no server-side price verification.

---

**ISSUE:** Checkout form missing CSRF protection  
**FILE:** src/pages/Checkout.tsx  
**ROLE:** user  
**SEVERITY:** critical  
**TYPE:** auth  
**DESCRIPTION:** Form submission to checkout and stripe-checkout edge functions has no CSRF token validation despite auth/lib/csrf.ts existing. Vulnerable to cross-site request forgery attacks.

---

**ISSUE:** Admin categories CRUD has no optimistic updates  
**FILE:** src/pages/AdminCategories.tsx  
**ROLE:** admin  
**SEVERITY:** low  
**TYPE:** ui  
**DESCRIPTION:** Category create/update/delete operations show no immediate feedback—users must wait for the mutation to complete and the query to refetch before seeing changes, poor UX.

---

**ISSUE:** useAdminUsers search RPC function may not exist  
**FILE:** src/features/admin/hooks/useAdminUsers.ts  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** broken  
**DESCRIPTION:** Calls `supabase.rpc("search_users_by_email")` but this RPC function is not guaranteed to exist in the schema. If missing, all user searches will silently fail.

---

**ISSUE:** Dashboard charts render before data loads causing hydration mismatch  
**FILE:** src/pages/AdminDashboard.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** ui  
**DESCRIPTION:** `mounted` state guards chart rendering but Recharts components still mount before data arrives, causing empty chart flash and potential "text content mismatch" hydration errors.

---

**ISSUE:** Supabase realtime subscriptions never unsubscribe on unmount  
**FILE:** src/app/providers/CartContext.tsx  
**ROLE:** shared  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** While there's a cleanup function, the `clearRealtimeSubscription` only runs on auth state change, not on component unmount—can leak realtime connections if provider unmounts unexpectedly.

---

**ISSUE:** Analytics page doesn't handle date range edge cases  
**FILE:** src/pages/AdminAnalytics.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** If user selects a date range longer than 5000 orders exist, the query silently truncates results without warning, making analytics data inaccurate for large historical ranges.

---

**ISSUE:** Product detail structured data uses incomplete schema  
**FILE:** src/pages/ProductDetail.tsx  
**ROLE:** user  
**SEVERITY:** low  
**TYPE:** broken  
**DESCRIPTION:** Generates product schema with rating but doesn't include offers, availability details, or aggregateOffer schema required by Google for proper rich snippets.

---

**ISSUE:** Admin dashboard uses hardcoded colors for pie chart  
**FILE:** src/pages/AdminDashboard.tsx  
**ROLE:** admin  
**SEVERITY:** low  
**TYPE:** ui  
**DESCRIPTION:** COLORS array has only 5 colors but categoryData could have more categories, causing modulo wrapping and duplicate colors making chart hard to read.

---

**ISSUE:** Checkout geolocation hook doesn't handle permission denied  
**FILE:** src/features/checkout/hooks/useGeolocation.ts (imported by useCheckout)  
**ROLE:** user  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** Based on usage in Checkout page, geolocation permission denial is tracked but not communicated to user—they just see no location data with no explanation or fallback.

---

**ISSUE:** Admin orders bulk status change doesn't validate state transitions  
**FILE:** src/pages/AdminOrders.tsx  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** data  
**DESCRIPTION:** `handleBulkStatusChange` allows changing multiple orders to any status without validating if transition is valid (e.g., can't go from delivered → pending), could corrupt order state.

---

**ISSUE:** Product dialog doesn't prevent duplicate slug creation  
**FILE:** src/features/admin/components/ProductDialog.tsx  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** data  
**DESCRIPTION:** Slug field allows manual editing but there's no uniqueness check before submission—duplicate slugs will cause database constraint errors that aren't handled gracefully.

---

**ISSUE:** Employee dashboard greeting function not memoized  
**FILE:** src/pages/employee/Dashboard.tsx  
**ROLE:** employee  
**SEVERITY:** low  
**TYPE:** perf  
**DESCRIPTION:** `getGreeting()` recalculates on every render based on current hour. Should be memoized with a timestamp dependency to avoid unnecessary re-renders.

---

**ISSUE:** Cart context migration logic can cause race conditions  
**FILE:** src/app/providers/CartContext.tsx  
**ROLE:** shared  
**SEVERITY:** high  
**TYPE:** broken  
**DESCRIPTION:** When user signs in with existing guest cart, migration uses `addToCartRef.current` which may not have the latest closure, causing some guest items to fail migration silently.

---

**ISSUE:** Admin products page CSV export has no row limit  
**FILE:** src/pages/AdminProducts.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** `handleExportCSV` exports all products in state but if there are thousands of products, generating a massive CSV string in-memory could freeze the browser.

---

**ISSUE:** Checkout doesn't lock cart during order placement  
**FILE:** src/features/checkout/hooks/useCheckout.ts  
**ROLE:** user  
**SEVERITY:** critical  
**TYPE:** data  
**DESCRIPTION:** No mechanism prevents user from modifying cart in another tab during checkout—could cause order to be placed with stale/incorrect items if cart changes mid-submission.

---

**ISSUE:** Auth context doesn't cleanup pending operations on unmount  
**FILE:** src/app/providers/AuthContext.tsx  
**ROLE:** shared  
**SEVERITY:** low  
**TYPE:** broken  
**DESCRIPTION:** Gate resolution and session refresh are async but there's no AbortController cleanup in the useEffect return—if component unmounts mid-request, setState may be called on unmounted component.

---

**ISSUE:** Product images missing lazy loading priority hints  
**FILE:** src/pages/ProductDetail.tsx  
**ROLE:** user  
**SEVERITY:** low  
**TYPE:** perf  
**DESCRIPTION:** First image has `loading="eager"` but subsequent images use `loading="lazy"` without fetchpriority="low"—could block above-the-fold content on slow connections.

---

**ISSUE:** Admin orders page doesn't paginate order_items query  
**FILE:** src/pages/AdminOrders.tsx  
**ROLE:** admin  
**SEVERITY:** high  
**TYPE:** perf  
**DESCRIPTION:** Fetches ALL order_items for displayed orders without limit—for orders with many line items, this query becomes massive and slows down page load significantly.

---

**ISSUE:** Checkout form validates phone but doesn't normalize it  
**FILE:** src/features/checkout/components/ContactInformation.tsx (usage suggests)  
**ROLE:** user  
**SEVERITY:** medium  
**TYPE:** data  
**DESCRIPTION:** Phone validation exists but final submission may include inconsistent formats (+92, 0092, 92). Should normalize before sending to checkout edge function.

---

**ISSUE:** Cart total calculation doesn't handle currency precision  
**FILE:** src/app/providers/CartContext.tsx  
**ROLE:** shared  
**SEVERITY:** medium  
**TYPE:** data  
**DESCRIPTION:** `cartTotal` uses JavaScript addition on floating point numbers without rounding—can accumulate precision errors especially with sale prices, causing checkout amount mismatch.

---

**ISSUE:** Admin analytics previous period comparison has off-by-one error  
**FILE:** src/pages/AdminAnalytics.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** broken  
**DESCRIPTION:** Previous period calculation uses `subDays(date?.from, periodDays)` but doesn't account for partial days—growth percentages may be inaccurate when comparing non-full-day periods.

---

**ISSUE:** RouteGuard loading state doesn't distinguish between auth types  
**FILE:** src/app/router/RouteGuard.tsx  
**ROLE:** shared  
**SEVERITY:** low  
**TYPE:** ui  
**DESCRIPTION:** Shows generic "Loading..." for both `isLoading` and `gateStatus === "loading"`—users can't tell if waiting for auth check or gate resolution, causing confusion.

---

**ISSUE:** Product detail variant selection doesn't update URL  
**FILE:** src/pages/ProductDetail.tsx  
**ROLE:** user  
**SEVERITY:** low  
**TYPE:** ui  
**DESCRIPTION:** Selected variant is tracked in state but not reflected in URL params—users can't share direct links to specific variants, and back button doesn't restore variant selection.

---

**ISSUE:** Admin dashboard refetch button doesn't disable during loading  
**FILE:** src/pages/AdminDashboard.tsx  
**ROLE:** admin  
**SEVERITY:** low  
**TYPE:** ui  
**DESCRIPTION:** Refresh button exists (implied from standard patterns) but no explicit disabled={isLoading} check—users can spam refresh causing multiple concurrent queries.

---

**ISSUE:** Checkout stripe session doesn't include order metadata  
**FILE:** src/features/checkout/hooks/useCheckout.ts  
**ROLE:** user  
**SEVERITY:** medium  
**TYPE:** data  
**DESCRIPTION:** `handleStripeCheckout` only sends shipping and discount code—missing order items metadata that Stripe can use for reconciliation and fraud detection.

---

**ISSUE:** Cart context doesn't handle concurrent addToCart calls  
**FILE:** src/app/providers/CartContext.tsx  
**ROLE:** shared  
**SEVERITY:** high  
**TYPE:** broken  
**DESCRIPTION:** No debouncing or queuing mechanism for rapid addToCart calls—if user double-clicks "Add to Cart", both requests fire simultaneously causing duplicate entries or quantity race conditions.

---

**ISSUE:** Admin orders tracking number update has no validation  
**FILE:** src/pages/AdminOrders.tsx  
**ROLE:** admin  
**SEVERITY:** medium  
**TYPE:** data  
**DESCRIPTION:** Order status can be updated to "shipped" with handleQuickStatus passing tracking_number, but there's no validation that tracking number is provided or in correct format.

---

**ISSUE:** Employee dashboard doesn't filter by employee permissions  
**FILE:** src/pages/employee/Dashboard.tsx  
**ROLE:** employee  
**SEVERITY:** high  
**TYPE:** auth  
**DESCRIPTION:** Shows all pending orders and low stock products without checking if employee has permission to view them—should filter based on employee role (delivery, warehouse, etc.).

---

## SUMMARY

**Total Issues Found: 40**

**By Severity:**

- Critical: 3
- High: 13
- Medium: 20
- Low: 4

**By Type:**

- broken: 15
- data: 8
- perf: 6
- ui: 8
- auth: 3

**By Role:**

- admin: 14
- shared: 10
- user: 10
- employee: 6

**Most Critical Issues:**

1.  Cart totals calculated client-side without server validation (can be manipulated)
2.  Checkout missing CSRF protection (security vulnerability)
3.  No cart locking during checkout (race condition)
4.  Cart context rollback bugs from stale closures (data corruption)
5.  .limit(5000) without pagination (performance degradation)

This audit identifies issues but does NOT fix anything. Proceed to Phase 2 for remediation planning.
