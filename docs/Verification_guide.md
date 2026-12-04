# Verification & Test Guide — Admin Order System Audit (Phases 1–6)

One file to verify every phase of the audit in `docs/Implementaion_plan.md`.
Each phase has **SQL checks** (schema/RPC/trigger level) and **UI checks**
(browser, admin/employee panel).

**Project:** `sburayooxkrtspryhlhg` (Luxe, Sydney)

---

## 0. How to use this guide

**Run the SQL here** → Supabase Dashboard → **SQL Editor** (recommended — it shows
every result set and handles `BEGIN…ROLLBACK`).

If you use the CLI instead (`supabase db query --linked`), be aware of these quirks:

- Only the **first** result set is returned — multi-statement results are unreliable.
- `$$`-quoted `DO` blocks and multi-line transactions often fail — prefer the Dashboard.
- Never run two `supabase db query` calls **in parallel** — they race the login-role
  token and can trip the pooler's auth circuit breaker. Run serially.

**Safety:** every script that writes data is wrapped in `BEGIN…ROLLBACK`, so nothing
persists. Statements labeled **“run alone, expect an error”** persist nothing either
(a failing statement rolls back itself).

### Known identities

| Purpose                               | UUID                                   |
| ------------------------------------- | -------------------------------------- |
| Staff/admin (must PASS the guard)     | `5a45818e-49b1-402a-a698-9a9af35a2cb2` |
| Non-staff/customer (must be REJECTED) | `99999999-9999-4999-8999-999999999999` |

To use your own staff account instead of the hardcoded id, run:

```sql
SELECT ur.user_id, u.email, ur.role
FROM public.user_roles ur
JOIN auth.users u ON u.id = ur.user_id
WHERE ur.active
ORDER BY ur.role;
```

`is_employee()` passes for roles: `admin, employee, delivery, warehouse, support,
product_manager, content_creator` (must be `active = true`).

### Shared fixture

Most scripts create a throwaway product/variant/order. You can paste this block
into any script (the ids are reused; it always rolls back):

```sql
-- FIXTURE ----------------------------------------------------------------
INSERT INTO public.products (id, name, price, category, slug, stock, reserved)
VALUES ('00000000-0000-4000-8000-000000000001','Verification Product',10,'accessories','verification-product',5,2);
INSERT INTO public.product_variants (id, product_id, size, color, stock, reserved)
VALUES ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','M','Black',3,2);
INSERT INTO public.orders (id, user_id, order_number, total_amount, shipping_address_line1, shipping_city, shipping_state, shipping_postal_code, shipping_country, status)
VALUES ('00000000-0000-4000-8000-000000000003','5a45818e-49b1-402a-a698-9a9af35a2cb2','TEST-VERIFY-1',20,'1 Test St','Sydney','NSW','2000','AU','processing');
INSERT INTO public.order_items (order_id, product_id, product_name, quantity, price, size, color)
VALUES ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','Verification Product',2,10,'M','Black');
```

To make the RPC “see” a caller (the guard reads `auth.uid()`), set the JWT claim
for the current transaction **before** calling it:

```sql
SELECT set_config('request.jwt.claim.sub', '<staff-or-nonstaff-uuid>', true);
```

---

## Phase 1 — Security (RPCs are staff-only)

**What changed:**

- `ship_order_stock` / `cancel_order_stock` now raise
  `P0001: Forbidden: staff access required` unless `is_employee(auth.uid())`.
- `reserve_product_stock_safe` / `reserve_variant_stock_safe` EXECUTE revoked from
  `anon`/`authenticated` (service_role only).

### SQL 1A — Staff passes (run in one script)

```sql
BEGIN;
SELECT set_config('request.jwt.claim.sub', '5a45818e-49b1-402a-a698-9a9af35a2cb2', true);
-- FIXTURE (paste from section 0)
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
ROLLBACK;
```

**Expected:** `true |` (one row).

### SQL 1B — Customer rejected (run alone, expect an error)

```sql
SELECT set_config('request.jwt.claim.sub', '99999999-9999-4999-8999-999999999999', true);
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
```

**Expected:** `ERROR: P0001 Forbidden: staff access required`
(Same for `cancel_order_stock`.) Note: the staff check runs _before_ the
“order not found” check, so no fixture is needed.

### SQL 1C — Reserve functions no longer client-callable

```sql
SELECT p.proname,
       has_function_privilege('anon', p.oid, 'EXECUTE')          AS anon_exe,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authn_exe,
       has_function_privilege('service_role', p.oid, 'EXECUTE')  AS svc_exe
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('reserve_product_stock_safe','reserve_variant_stock_safe');
```

**Expected:** `anon_exe = false`, `authn_exe = false`, `svc_exe = true`.

### UI 1D — Real-world cross-check (optional)

Log in as a normal customer, open DevTools, and run:

```js
const { data, error } = await supabase.rpc("cancel_order_stock", {
  p_order_id: "<any order uuid>",
});
console.log(data, error);
```

**Expected:** an error (e.g. `Forbidden: staff access required`), never `data`.

**Note:** `ship_order_stock`/`cancel_order_stock` intentionally keep EXECUTE grants
for `authenticated` because the admin/employee/warehouse panels call them from the
browser — the _function body_ enforces the staff gate (defense in depth).

| Check                     | Pass? |
| ------------------------- | ----- |
| 1A staff succeeds         | ☐     |
| 1B customer rejected      | ☐     |
| 1C reserve grants revoked | ☐     |
| 1D browser rejection      | ☐     |

---

## Phase 2 — Silent stock-update failure is now surfaced

**What changed (frontend):**

- All 4 call sites check `data?.[0]?.success` (and show `error_message`):
  `src/pages/AdminOrders.tsx` (`handleQuickStatus` ~317, `handleBulkStatusChange` ~194),
  `src/features/employee/hooks/useEmployeeOrders.ts` (~84),
  `src/pages/employee/WarehouseDashboard.tsx` `handleMarkShipped` (~190),
  `src/features/admin/components/DeliveryAssignmentDialog.tsx` (~149).
- Stock RPC runs **first**; `orders.status` is only updated if it succeeds.
- Bulk mode reports per-order failures by order number.

### SQL 2A — RPC reports insufficient stock correctly

```sql
BEGIN;
SELECT set_config('request.jwt.claim.sub', '5a45818e-49b1-402a-a698-9a9af35a2cb2', true);
INSERT INTO public.products (id, name, price, category, slug, stock, reserved)
VALUES ('00000000-0000-4000-8000-000000000001','Verification Product',10,'accessories','verification-product',0,0);
INSERT INTO public.orders (id, user_id, order_number, total_amount, shipping_address_line1, shipping_city, shipping_state, shipping_postal_code, shipping_country, status)
VALUES ('00000000-0000-4000-8000-000000000003','5a45818e-49b1-402a-a698-9a9af35a2cb2','TEST-VERIFY-1',20,'1 Test St','Sydney','NSW','2000','AU','processing');
INSERT INTO public.order_items (order_id, product_id, product_name, quantity, price, size, color)
VALUES ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','Verification Product',2,10,'M','Black');
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
SELECT status FROM public.orders WHERE id = '00000000-0000-4000-8000-000000000003';
ROLLBACK;
```

**Expected:** `false | Insufficient stock for shipped item`, and the order is still
`processing` (the RPC never touches status — the frontend won’t either on failure).

### UI 2B — Real flow (single + bulk)

1. In the admin panel, open a product and set its stock below an order’s quantity.
2. On a `processing` order for that product, use the row menu → **Mark as Shipped**.
   **Expected:** error toast `Stock update failed: Insufficient stock for shipped item`;
   order **stays** `processing`; stock unchanged.
3. Select several such orders → **Bulk → Mark as Shipped**.
   **Expected:** a per-order failure toast naming the failing order number(s); those
   orders stay `processing`.

| Check                                   | Pass? |
| --------------------------------------- | ----- |
| 2A RPC returns `false` on low stock     | ☐     |
| 2B single ship blocked with toast       | ☐     |
| 2B bulk ship reports per-order failures | ☐     |

---

## Phase 3 — Idempotency guards

**What changed:** `ship_order_stock` no-ops when status is `shipped/delivered/cancelled`;
`cancel_order_stock` no-ops when status is `cancelled`. (The guard is _status-based_,
so the scripts below update the order status between calls, exactly like the frontend does.)

### SQL 3A — Double-ship deducts once

```sql
BEGIN;
SELECT set_config('request.jwt.claim.sub', '5a45818e-49b1-402a-a698-9a9af35a2cb2', true);
-- FIXTURE (product stock 5/res 2; variant stock 3/res 2; order qty 2)
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
-- variant after first ship:
SELECT stock, reserved FROM public.product_variants WHERE id='00000000-0000-4000-8000-000000000002';
-- simulate the frontend marking the order shipped:
UPDATE public.orders SET status='shipped' WHERE id='00000000-0000-4000-8000-000000000003';
-- second ship must be a no-op:
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
SELECT stock, reserved FROM public.product_variants WHERE id='00000000-0000-4000-8000-000000000002';
SELECT count(*) FROM public.inventory_adjustments WHERE notes = 'Order 00000000-0000-4000-8000-000000000003';
ROLLBACK;
```

**Expected:** first ship → variant `1 / 0`, one `sale` row; second ship → `true`,
variant still `1 / 0`, adjustment count still `1`.

### SQL 3B — Double-cancel restores once

```sql
BEGIN;
SELECT set_config('request.jwt.claim.sub', '5a45818e-49b1-402a-a698-9a9af35a2cb2', true);
-- FIXTURE (variant stock 3/res 2; order qty 2)
SELECT * FROM public.cancel_order_stock('00000000-0000-4000-8000-000000000003');
-- reservation released, stock untouched:
SELECT stock, reserved FROM public.product_variants WHERE id='00000000-0000-4000-8000-000000000002';
UPDATE public.orders SET status='cancelled' WHERE id='00000000-0000-4000-8000-000000000003';
-- second cancel must be a no-op:
SELECT * FROM public.cancel_order_stock('00000000-0000-4000-8000-000000000003');
SELECT stock, reserved FROM public.product_variants WHERE id='00000000-0000-4000-8000-000000000002';
SELECT count(*) FROM public.inventory_adjustments WHERE notes = 'Order 00000000-0000-4000-8000-000000000003';
ROLLBACK;
```

**Expected:** first cancel → variant `3 / 0`, one `cancellation` row; second cancel →
`true`, variant still `3 / 0`, adjustment count still `1`.

**Known limitation (documented in the code):** the guard reads `orders.status`, so a
stock RPC that fires _before_ the status write commits (e.g. two rapid clicks) can
still double-run. The frontend mitigates by awaiting the RPC before updating status.

| Check                          | Pass? |
| ------------------------------ | ----- |
| 3A double-ship deducts once    | ☐     |
| 3B double-cancel restores once | ☐     |

---

## Phase 4 — Real payment fields (no more fabricated labels)

**What changed:**

- `orders.payment_method` (`stripe`/`cod`, nullable) and `orders.payment_status`
  (`unpaid`/`paid`/`refunded`/`failed`, default `unpaid`) + CHECK constraints.
- Trigger `trg_cod_paid_on_delivery`: a COD order flipping to `delivered` → `paid`.
- Legacy orders backfilled to `cod`; legacy delivered → `paid`.
- Edge functions set the fields explicitly: `checkout` (COD → `cod`/`unpaid`),
  `stripe-webhook` + `verify-stripe-payment` (Stripe → `stripe`/`paid`).
- UI badge reads the real columns; cancelling a paid order no longer claims `Refunded`.

### SQL 4A — Columns exist

```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema='public' AND table_name='orders'
  AND column_name IN ('payment_method','payment_status');
```

**Expected:** `payment_method` text, nullable, no default; `payment_status` text,
NOT NULL, default `'unpaid'`.

### SQL 4B — Invalid values rejected (run each alone, expect an error)

```sql
INSERT INTO public.orders (id, user_id, order_number, total_amount, shipping_address_line1, shipping_city, shipping_state, shipping_postal_code, shipping_country, status, payment_method)
VALUES ('00000000-0000-4000-8000-000000000003','5a45818e-49b1-402a-a698-9a9af35a2cb2','TEST-BAD-1',20,'1 Test St','Sydney','NSW','2000','AU','processing','paypal');
```

**Expected:** `ERROR: violates check constraint "orders_payment_method_check"`.
Repeat with `payment_status = 'weird'` → `orders_payment_status_check` violation.

### SQL 4C — COD → delivered flips to paid (trigger)

```sql
BEGIN;
INSERT INTO public.orders (id, user_id, order_number, total_amount, shipping_address_line1, shipping_city, shipping_state, shipping_postal_code, shipping_country, status, payment_method)
VALUES ('00000000-0000-4000-8000-000000000003','5a45818e-49b1-402a-a698-9a9af35a2cb2','TEST-COD-1',20,'1 Test St','Sydney','NSW','2000','AU','processing','cod');
SELECT payment_status FROM public.orders WHERE id='00000000-0000-4000-8000-000000000003'; -- unpaid
UPDATE public.orders SET status='delivered' WHERE id='00000000-0000-4000-8000-000000000003';
SELECT payment_status FROM public.orders WHERE id='00000000-0000-4000-8000-000000000003'; -- paid
ROLLBACK;
```

**Expected:** `unpaid` → `paid` after the status update.

### SQL 4D — Backfill state (read-only)

```sql
SELECT order_number, status, payment_method, payment_status, stripe_session_id
FROM public.orders
ORDER BY created_at;
```

**Expected:** the 4 legacy delivered orders are `cod`/`paid`; `stripe_session_id` is
NULL (no Stripe order has ever been placed).

### UI 4E — Badges & cancel behavior

1. Admin → Orders. **Expected:** each order shows a real badge
   (`PAID · STRIPE`, `UNPAID · COD`, `REFUNDED`, `PAYMENT FAILED`, `UNPAID · —`) —
   never the old fabricated “Captured”/“Paid” derived from status.
2. Place a test Stripe order and a COD order; **Expected:** the two are distinguishable.
3. Cancel a paid order; **Expected:** the badge does **not** silently flip to
   `Refunded` (no refund API is called — it should show e.g. `PAID`/cancelled state).

| Check                                 | Pass? |
| ------------------------------------- | ----- |
| 4A columns present                    | ☐     |
| 4B constraints reject bad values      | ☐     |
| 4C trigger flips COD→paid on delivery | ☐     |
| 4D backfill correct                   | ☐     |
| 4E badges real; cancel ≠ refund       | ☐     |

---

## Phase 5 — Tracking number consistency (bulk vs single)

**What changed:** `src/pages/AdminOrders.tsx` — bulk “Mark as Shipped” and quick ship
now auto-generate a `LUX-TR-*` tracking number when none exists (matching the
single-order dialog), write it with the status, and include it in the shipped email.

### UI 5A — Bulk ship auto-generates tracking

1. Admin → Orders. Select several `processing` orders that have **no** tracking number.
2. **Bulk → Mark as Shipped.**
3. **Expected:** every shipped order now has a `LUX-TR-*` tracking number; the shipped
   emails include each order’s tracking number.

### UI 5B — Quick ship auto-generates tracking

Use the row menu **Mark as Shipped** on an order without tracking.
**Expected:** same auto-generated `LUX-TR-*`, written to the DB and emailed.

### SQL 5C — Confirm in the DB (after UI steps)

```sql
SELECT order_number, status, tracking_number, shipped_at
FROM public.orders
WHERE status = 'shipped' AND shipped_at IS NOT NULL
ORDER BY shipped_at DESC;
```

**Expected:** every shipped order has a non-null `tracking_number` and `shipped_at`.

| Check                              | Pass? |
| ---------------------------------- | ----- |
| 5A bulk ship generates tracking    | ☐     |
| 5B quick ship generates tracking   | ☐     |
| 5C tracking persisted + shipped_at | ☐     |

---

## Phase 6 — Inventory audit trail now records “sales”

**What changed:** `ship_order_stock` inserts an `inventory_adjustments` row per item on
shipment: `reason='sale'`, `quantity_change = -qty` (negative, matching the signed
convention used by admin-inventory), `notes = 'Order <id>'`. Before, only cancellations
were logged, so the history never showed the stock actually going out.

### SQL 6A — Product branch (no matching variant)

```sql
BEGIN;
SELECT set_config('request.jwt.claim.sub', '5a45818e-49b1-402a-a698-9a9af35a2cb2', true);
INSERT INTO public.products (id, name, price, category, slug, stock, reserved)
VALUES ('00000000-0000-4000-8000-000000000001','Verification Product',10,'accessories','verification-product',5,2);
INSERT INTO public.orders (id, user_id, order_number, total_amount, shipping_address_line1, shipping_city, shipping_state, shipping_postal_code, shipping_country, status)
VALUES ('00000000-0000-4000-8000-000000000003','5a45818e-49b1-402a-a698-9a9af35a2cb2','TEST-VERIFY-1',20,'1 Test St','Sydney','NSW','2000','AU','processing');
INSERT INTO public.order_items (order_id, product_id, product_name, quantity, price, size, color)
VALUES ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','Verification Product',2,10,'M','Black');
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
SELECT quantity_change, reason, notes FROM public.inventory_adjustments WHERE notes='Order 00000000-0000-4000-8000-000000000003';
SELECT stock, reserved FROM public.products WHERE id='00000000-0000-4000-8000-000000000001';
ROLLBACK;
```

**Expected:** `true`; audit row `-2 | sale | Order 00000000-…-000000000003`;
product stock `3 / 0` (was 5/2).

### SQL 6B — Variant branch

```sql
BEGIN;
SELECT set_config('request.jwt.claim.sub', '5a45818e-49b1-402a-a698-9a9af35a2cb2', true);
-- FIXTURE (full fixture incl. variant)
SELECT * FROM public.ship_order_stock('00000000-0000-4000-8000-000000000003');
SELECT variant_id, quantity_change, reason, notes FROM public.inventory_adjustments WHERE notes='Order 00000000-0000-4000-8000-000000000003';
SELECT stock, reserved FROM public.product_variants WHERE id='00000000-0000-4000-8000-000000000002';
ROLLBACK;
```

**Expected:** `true`; audit row has `variant_id` set, `-2 | sale | Order …`; variant
stock `1 / 0` (was 3/2).

### SQL 6C — Adjustment history overview (read-only)

```sql
SELECT reason, count(*) AS rows, sum(quantity_change) AS net_qty
FROM public.inventory_adjustments
GROUP BY reason
ORDER BY reason;
```

**Expected:** `sale` rows present (from any real shipments) alongside `cancellation`
and any manual adjustments.

| Check                                  | Pass? |
| -------------------------------------- | ----- |
| 6A product-branch `sale` row           | ☐     |
| 6B variant-branch `sale` row           | ☐     |
| 6C history shows sales + cancellations | ☐     |

---

## Final summary

| Phase | Fix                               | SQL verified | UI verified |
| ----- | --------------------------------- | ------------ | ----------- |
| 1     | Stock RPCs staff-only             | ☐            | ☐           |
| 2     | Surface stock-update failures     | ☐            | ☐           |
| 3     | Idempotency guards                | ☐            | —           |
| 4     | Real payment fields + badges      | ☐            | ☐           |
| 5     | Tracking consistency (bulk/quick) | ☐            | ☐           |
| 6     | `sale` audit trail on shipment    | ☐            | —           |

All done? The audit is closed. Remaining known follow-ups (not part of these phases):
`verify-stripe-payment` still deducts stock directly instead of using the `reserve_*`
RPCs; `ship_order_stock`/`cancel_order_stock` are not atomic across multiple line items
(partial failure leaves earlier lines applied). MCP tools point at the **Vaulta**
project, not Luxe — use the CLI/Dashboard for Luxe checks.
