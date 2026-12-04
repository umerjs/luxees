# Luxee Store — Admin Order System: Audit Findings & Fix Plan

Scope: `src/pages/AdminOrders.tsx`, `supabase/migrations/20260611000005_inventory_reservation.sql`
(RPCs `ship_order_stock` / `cancel_order_stock`), `supabase/functions/stripe-webhook`,
`supabase/functions/checkout`.

Each item below is grounded in the actual code (file + line references), ordered by
severity. Feed each phase to OpenCode as its own task — don't do this in one giant
prompt, since each fix needs manual verification before moving to the next.

---

## 🔴 Phase 1 — Security hole (fix first, before anything else)

**`ship_order_stock` and `cancel_order_stock` are callable by ANY logged-in customer,
for ANY order.**

- File: `supabase/migrations/20260611000005_inventory_reservation.sql`, bottom of file:
  `GRANT EXECUTE ON FUNCTION public.ship_order_stock(UUID) TO authenticated;`
  `GRANT EXECUTE ON FUNCTION public.cancel_order_stock(UUID) TO authenticated;`
- Neither function checks the caller's role or order ownership internally — they're
  `SECURITY DEFINER`, meaning they run with elevated privileges regardless of who calls them.
- **Impact:** any customer with a valid login can open dev tools and run
  `supabase.rpc('cancel_order_stock', { p_order_id: '<any-order-uuid>' })` directly from
  the browser console and manipulate stock/reservation counts on _any_ order in the store,
  including orders that aren't theirs.

**Fix direction:** add an admin-role check inside both functions (mirror the pattern
already used in `supabase/functions/admin-products/index.ts`'s auth check — query
`user_roles` for `role = 'admin'` and raise an exception if it doesn't match), OR revoke
the `authenticated` grant entirely and only call these RPCs from an admin-authenticated
edge function (server-side), never directly from the client.

**Manual verification:** log in as a non-admin customer, open dev tools, try calling both
RPCs against an order that isn't theirs. Should be rejected after the fix.

---

## 🔴 Phase 2 — Silent failure: order status changes even when stock update fails

**The frontend never checks whether the stock RPC actually succeeded.**

- File: `src/pages/AdminOrders.tsx`, `handleQuickStatus` (~line 259–280)
- `ship_order_stock`/`cancel_order_stock` return a **table row** `{ success, error_message }`
  — they don't throw on failure (e.g. "Insufficient stock for shipped item" is returned as
  `success: false`, not as a thrown Postgres error).
- The frontend only destructures `error` from the RPC call:
  ```ts
  const { error: shipError } = await supabase.rpc("ship_order_stock", {
    p_order_id: orderId,
  });
  if (shipError) logger.error("Ship stock error", shipError);
  ```
  `shipError` will be `null` even when the function explicitly reports failure — `data`
  (which holds the real result) is discarded entirely.
- **Consequence:** the DB order `status` is already updated to `"shipped"`/`"cancelled"`
  _before_ this RPC even runs (line ~259, the `.update({ status: newStatus })` call happens
  first). If the RPC then silently "fails," the order shows as shipped/cancelled in the
  admin panel while stock was never actually adjusted — inventory quietly drifts out of sync
  with reality, with zero visible error.
- **Same bug, worse, in `handleBulkStatusChange`** (~line 227–236): results of the RPC calls
  aren't even logged, let alone checked — `Promise.allSettled` results are discarded outright.

**Fix direction:**

1. Check `data?.[0]?.success` (and surface `data?.[0]?.error_message`) on every RPC call, not
   just the transport-level `error`.
2. Reorder operations: attempt the stock RPC _first_, and only update `orders.status` if it
   succeeds. If it fails, show the real error and leave the order status unchanged.
3. In bulk mode, track per-order success/failure and report which specific orders failed
   (by order number), not just a blanket "Updated N orders."

**Manual verification:** pick a product, set its stock to less than an order's quantity,
then try to mark that order "shipped." Before the fix: order silently shows "shipped," stock
untouched, no error. After the fix: status change should be rejected with a visible error.

---

## 🟠 Phase 3 — No idempotency guard on stock RPCs

- Same file/functions as Phase 1.
- Neither `ship_order_stock` nor `cancel_order_stock` checks the order's _current_ status
  before running. If either gets triggered twice for the same order (double-click, retry
  after a network blip, bulk + quick-action race), stock gets deducted or restored twice.
- **Fix direction:** at the top of each function, check the order's current `status` and
  no-op (return `success: true`) if the transition has already happened — e.g.
  `cancel_order_stock` should check `status != 'cancelled'` before proceeding, and same for
  `ship_order_stock` and `status != 'shipped'`.

**Manual verification:** rapidly double-click the "Ship" action on one order; check
`inventory_adjustments` and the product's `stock` value — quantity should only move once.

---

## 🟠 Phase 4 — "Payment status" is fabricated, not real

- File: `src/pages/AdminOrders.tsx`, `getPaymentStatus()` (~line 315):
  ```ts
  const getPaymentStatus = (status: string) => {
    if (["completed", "processing", "shipped"].includes(status)) return "Paid";
    if (status === "cancelled") return "Refunded";
    return "Pending";
  };
  ```
- There is **no `payment_status` or `payment_method` column anywhere** in the `orders`
  table (confirmed against the full schema dump) — "Paid"/"Refunded"/"Pending" labels are
  guessed purely from fulfillment status.
- The store _does_ have real Stripe integration (`supabase/functions/stripe-webhook`,
  `supabase/functions/checkout`) which sets `status: "processing"` on a confirmed Stripe
  payment — but nothing distinguishes a Stripe-paid order from a COD (cash-on-delivery)
  order once both land in `"processing"`.
- **"Refunded" is shown automatically whenever an order is cancelled — even though there is
  no refund logic anywhere in the codebase.** Cancelling a Stripe-paid order does not call
  Stripe's refund API. Admins (and customers, if this label is ever shown to them) could
  believe a refund was issued when nothing happened financially.

**Fix direction:**

1. Add real `payment_method` (`stripe` / `cod`) and `payment_status` (`unpaid` / `paid` /
   `refunded` / `failed`) columns to `orders`.
2. Set `payment_method`/`payment_status` explicitly at checkout (Stripe success →
   `paid`/`stripe`; COD → `unpaid`/`cod`) and in the Stripe webhook handler.
3. Stop deriving payment status from fulfillment status in the UI — read the real column.
4. When an admin cancels a Stripe-paid order, either integrate Stripe's refund API or, at
   minimum, don't auto-label it "Refunded" — show "Cancelled — refund needed" until a human
   confirms the refund actually happened.

**Manual verification:** place one Stripe test-mode order and one COD order; confirm the
admin panel can now tell them apart, and confirm cancelling a paid order doesn't silently
claim "Refunded" without a real refund.

---

## 🟡 Phase 5 — Validation inconsistency between single and bulk actions

- File: `src/pages/AdminOrders.tsx`
- `handleQuickStatus` (~line 254) requires a tracking number before allowing `"shipped"`.
- `handleBulkStatusChange` (~line 192–218) has **no equivalent check** — bulk-shipping
  orders skips the tracking number requirement entirely.

**Fix direction:** either require tracking numbers to already be set on selected orders
before allowing a bulk "ship" action, or prompt for one during the bulk flow.

**Manual verification:** select several orders with no tracking number, try bulk "Mark as
Shipped" — should be blocked or prompt for tracking, matching the single-order behavior.

---

## 🟡 Phase 6 — Inventory audit trail is incomplete

- `cancel_order_stock` inserts into `inventory_adjustments` on every cancellation.
- `ship_order_stock` does **not** insert any `inventory_adjustments` row when stock is
  deducted on shipment — so the audit trail (`AdminInventory.tsx`'s adjustment history,
  presumably) is missing every "sale" deduction, only ever showing cancellations.

**Fix direction:** add an `INSERT INTO inventory_adjustments (..., reason: 'sale', ...)`
in `ship_order_stock`, mirroring what `cancel_order_stock` already does.

**Manual verification:** ship an order, check `inventory_adjustments` for a corresponding
`'sale'` row.

---

## How to run this with OpenCode

Do these **one phase at a time**, in order — each phase changes state the next phase's
manual verification depends on:

1. Paste one phase's section into OpenCode as its own task, with the file/line references
   included so it doesn't have to rediscover them.
2. After OpenCode makes the change, run the "Manual verification" step yourself before
   moving to the next phase — these are exactly the checks that need a human, not just a
   compiler.
3. Phases 1–3 are the ones actually causing the "so many bugs" — fix those first even if
   you don't get to 4–6 immediately; they're the ones silently corrupting your inventory
   and letting customers touch order data they shouldn't be able to reach.
