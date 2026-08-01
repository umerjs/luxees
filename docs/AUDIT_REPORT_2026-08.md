# Luxee Store — Security & Code Audit Report

**Date:** 2026-08-01
**Scope:** Full-stack audit (React 19 frontend, Supabase Edge Functions, Postgres migrations/RLS, Stripe checkout)
**Method:** Static analysis of source + migrations; baseline build verification; targeted verification of every reported finding against source. Dynamic/live testing was not performed (requires deployed Supabase + Stripe credentials).

## Baseline

| Check | Result |
|---|---|
| `npm run lint` | Passes |
| `npx tsc -b` | Passes |
| `npm run build` | Succeeds |
| Committed secrets in `.env.local` | None (gitignored) |

## Severity Legend

- **P0** — Critical: exploitable security flaw, broken critical flow, or data-integrity risk. Fix immediately.
- **P1** — High: security/functional defect with meaningful impact; fix in current cycle.
- **P2** — Medium: abuse vectors, missing hardening, or dead/broken UI; schedule next.
- **P3** — Low: code debt / polish.

---

## Findings

### LUX-001 [P0] — Password reset flow is broken at the code-verification step

**Category:** Critical Bug / Functional
**Location:** `src/pages/ForgotPassword.tsx:195`, `supabase/functions/verify-password-reset/index.ts`

**Description:** The frontend invokes edge function `verify-password-reset-code` (`handleVerifyCode`), but no such function exists in `supabase/functions/` and no RPC by that name exists in any migration. Only `verify-password-reset` (final reset step) is deployed. Every attempt to verify the 6-digit code returns 404/error, so users can never reach the password-change step.

**Steps to reproduce:**
1. Go to `/forgot-password`, request a reset code.
2. Enter the emailed 6-digit code.
3. `supabase.functions.invoke("verify-password-reset-code", …)` is called → function not found → error toast, stuck on the code step.

**Expected:** Code validates and user proceeds to set a new password.
**Actual:** Flow is permanently blocked at step 2.

**Suggested fix:** Deploy a `verify-password-reset-code` edge function (mirroring `verify-password-reset`'s code check, without the password update) — or call `verify-password-reset` with a `verifyOnly` flag. See also LUX-003 before shipping.

---

### LUX-002 [P0] — Inventory RPCs are `SECURITY DEFINER` with no authorization check

**Category:** Security (privilege escalation / data integrity)
**Location:**
- `supabase/migrations/20260611000005_inventory_reservation.sql:194-197` (grants `reserve_product_stock_safe`, `reserve_variant_stock_safe`, `ship_order_stock`, `cancel_order_stock`)
- `supabase/migrations/20260310000000_atomic_stock_update_function.sql:16-19` (`update_product_stock`)
- `supabase/migrations/20260126150000_add_restock_function.sql:65-68` (`complete_return_and_restock`)

**Description:** These functions run as `SECURITY DEFINER` (bypass RLS) and are `GRANT EXECUTE … TO authenticated`, but none of them verify the caller's role. Any authenticated user (including a customer account) can deduct or restore stock on any product/variant, ship or cancel arbitrary orders, and write to `inventory_adjustments` — with no admin/employee check.

**Steps to reproduce:** With any authenticated JWT, call `select * from reserve_product_stock_safe('<any product id>', 1000)` or `ship_order_stock('<any order id>')`. Both succeed.

**Expected:** Only `admin`/`warehouse`/`employee` roles can mutate stock.
**Actual:** Any authenticated user can.

**Suggested fix:** Add a `has_role` check inside each function using `auth.uid()` joined to `user_roles` (or invoke `public.has_role(p_uid, ARRAY['admin','warehouse','employee'])`), return an error otherwise; add `SET search_path` (already present) and regression tests. Ideally also revoke direct `authenticated` grants and route through a single admin-checked edge function.

---

### LUX-003 [P0] — `verify-password-reset` has no brute-force protection on the 6-digit code

**Category:** Security (brute force)
**Location:** `supabase/functions/verify-password-reset/index.ts`

**Description:** The reset code is 6 numeric digits (10^6 space) and the endpoint is unauthenticated. There is no rate limit, no attempt counter, and no lockout on `verify-password-reset`. Codes are only invalidated after success. An attacker who obtains/guesses an email can brute-force the code. The stored hash is compared with plain `===` on hex strings (non-constant-time).

**Steps to reproduce:** POST to the function repeatedly with sequential codes for a target email; no throttling occurs.

**Expected:** Limited attempts per email/IP (e.g., 5/10min), incremental backoff, code invalidation after N failures.
**Actual:** Unlimited guesses.

**Suggested fix:** Reuse `checkRateLimit`/`otp_rate_limits` (as done in `verify-phone-otp`), add a failure counter to `password_reset_codes` (invalidate after 5 fails), and use `crypto.subtle` + constant-time compare (`timingSafeEqual` style). Apply to both the (missing) verify step and the reset step.

---

### LUX-004 [P0] — `verify-phone-otp` is unauthenticated and can verify any user's phone

**Category:** Security (account-takeover assist)
**Location:** `supabase/functions/verify-phone-otp/index.ts:20,88-96`

**Description:** The function never validates a JWT. It accepts `user_id` from the request body and, on successful OTP match, updates that user's `profiles` row to `phone_verified = true` (and overwrites `phone`). An attacker who has a phone number + a leaked/intercepted OTP (or who requested an OTP to their own phone) can mark an arbitrary victim's phone as verified, and can redirect 2FA/phone-reset flows.

**Steps to reproduce:** Obtain a valid OTP for `phone X`; POST `{ phone: X, code, user_id: <victim id> }` with no Authorization header → victim's profile marked verified.

**Expected:** Endpoint requires authentication and `user_id` must equal the authenticated user (or be derived server-side from the JWT).
**Actual:** Any unauthenticated caller can target any `user_id`.

**Suggested fix:** Require a valid JWT, drop `user_id` from the body, and set `user_id = auth.uid()` via a user-scoped client. Add ownership verification on `send-phone-otp` as well (LUX-014).

---

### LUX-005 [P1] — Auth gates are client-side only; no server-side enforcement

**Category:** Security (weak access control)
**Location:** `src/app/providers/AuthContext.tsx`, `src/app/router/RouteGuard.tsx`, `supabase/functions/resolve-auth-gate/index.ts`, `supabase/migrations/20260521000000_auth_gate.sql`

**Description:** `resolve-auth-gate` correctly computes the gate server-side and the `protect_profiles_auth_gate` trigger stops clients from forging the stored value. However, *enforcement* is UI-only (redirects). A user in `email_verify`/`two_factor`/`complete` state can bypass the redirect and call the Supabase API directly (read orders, cart, addresses, place orders, etc.). Nothing server-side blocks data access while a gate is active.

**Steps to reproduce:** Sign up, leave gate in `email_verify`/`complete`, open devtools, and call `supabase.from('orders').select('*')` or invoke `checkout` directly — all succeed.

**Expected:** Data/action access is denied server-side until the gate is cleared.
**Actual:** Redirect is cosmetic.

**Suggested fix:** Enforce the gate in RPCs / edge functions (e.g., `checkout`, order-fetching functions) by requiring `profiles.auth_gate` state, or apply a Postgres row-security helper that blocks non-`none` gate states for the affected tables.

---

### LUX-006 [P1] — Missing RPCs: `search_users_by_email`, `fix_auth_lockout`, `get_user_role`

**Category:** Functional / Missing
**Location:** `src/features/admin/hooks/useAdminUsers.ts:43`; referenced from security/management flows; none exist in `supabase/migrations/`

**Description:** Grep across all migrations finds only `set_auth_gate` defined — `search_users_by_email`, `fix_auth_lockout`, and `get_user_role` are never created. The admin users hook calls `search_users_by_email` and is therefore dead/broken code (the admin page works around it by querying `profiles` directly). `fix_auth_lockout` is referenced by lockout-recovery flows that will 404 at runtime.

**Steps to reproduce:** Invoke any of the three RPCs → `function does not exist`.

**Expected:** RPCs exist and are used consistently.
**Actual:** Missing; runtime failures + dead frontend code.

**Suggested fix:** Add migrations defining all three RPCs (with role checks and `SET search_path`), then rewire `useAdminUsers.ts`.

---

### LUX-007 [P1] — `admin-products` always parses a JSON body; GET requests return 500

**Category:** Critical Bug / Functional
**Location:** `supabase/functions/admin-products/index.ts:322` (handler reads `await req.json()` unconditionally; route allows `["POST", "GET"]`)

**Description:** `withValidation` permits GET, but every request body is parsed as JSON. A GET (no body) throws, is swallowed by the generic handler, and returns 500 — so the "list products" path via GET is unusable, and any frontend that issues a bodyless request breaks.

**Steps to reproduce:** `curl -X GET` to the function with a valid admin token → 500.

**Expected:** GET returns the product list without needing a body.
**Actual:** 500.

**Suggested fix:** Dispatch on `req.method` first; only parse JSON for POST/PUT; move `action` handling accordingly.

---

### LUX-008 [P1] — `.single()` on `user_roles` breaks multi-role staff

**Category:** Functional / Bug
**Location:** `supabase/functions/get-admin-users/index.ts:56`, `supabase/functions/get-dashboard-stats/index.ts:45`

**Description:** Both functions verify the caller with `.eq('role', ...)` … `.single()`. If a user legitimately holds more than one role (e.g., `admin` + `employee`, or `product_manager` + `content_creator`), the query returns multiple rows, `.single()` errors, and the function returns 403/denied — locking multi-role staff out of admin users and dashboard stats.

**Steps to reproduce:** Grant a user two roles; call `get-dashboard-stats` as that user → 403 Access denied.

**Expected:** Role check succeeds if the user has any allowed role.
**Actual:** 403 for multi-role users.

**Suggested fix:** Use `.in('role', ALLOWED_ROLES).maybeSingle()` or `select('role').eq('user_id', ...).in('role', ALLOWED_ROLES)` then check length; never `.single()` on a potentially multi-row set. (`admin-products` already does this correctly with `maybeSingle`.)

---

### LUX-009 [P1] — `send-review-notification` has no authentication

**Category:** Security (abuse / email spam)
**Location:** `supabase/functions/send-review-notification/index.ts`

**Description:** The function is unauthenticated and uses the service-role key. Anyone can POST `{ reviewId, action }` and trigger Resend emails to the review author's address, with attacker-controlled text reflected into the email HTML. This is a spam vector and can be used to harvest/verify the email of any review's owner.

**Steps to reproduce:** `curl -X POST … -d '{"reviewId":"<any>","action":"approved"}'` with no auth → email sent.

**Expected:** Only `admin`/`support` roles can trigger review notifications.
**Actual:** Anonymous callers can.

**Suggested fix:** Add a role check (same pattern as `admin-products`/`get-admin-users`) or invoke from a PG trigger instead; HTML-escape `review_text`/`reason` before embedding.

---

### LUX-010 [P2] — `newsletter-unsubscribe` is public and can unsubscribe any email

**Category:** Security (abuse)
**Location:** `supabase/functions/newsletter-unsubscribe/index.ts`

**Description:** No authentication and no per-subscriber token; it only needs an email address. Anyone can unsub any subscriber (harassment / list sabotage). The subscribe endpoint does have rate limiting (5/60min) but fails **open** on rate-limit errors (`newsletter-subscribe/index.ts:269-272`), weakening the protection.

**Steps to reproduce:** POST an arbitrary subscribed email to unsubscribe → removed.

**Expected:** Unsubscribe requires a signed token or ownership proof; subscribe does not fail open.
**Actual:** Public, tokenless unsubscribe.

**Suggested fix:** Issue a signed unsubscribe link/token (e.g., HMAC on email) or require authenticated session; remove fail-open rate limiting.

---

### LUX-011 [P2] — `security_settings` and `rate_limits` tables have RLS disabled

**Category:** Security (defense-in-depth)
**Location:** `supabase/migrations/20260224000000_security_hardening.sql`

**Description:** `ENABLE ROW LEVEL SECURITY` is applied to `security_audit_log` and `user_sessions`, but **not** to `security_settings` or `rate_limits` created in the same migration. Supabase default privileges grant table access to `anon`/`authenticated` on the `public` schema, so without RLS these config tables can be read/modified by clients depending on current grants.

**Steps to reproduce:** Attempt `select * from public.security_settings` / `public.rate_limits` with an anon key.

**Expected:** RLS enforced; writes restricted to service role.
**Actual:** RLS not enabled.

**Suggested fix:** `ALTER TABLE public.security_settings ENABLE ROW LEVEL SECURITY;` + `ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;` with no policies (deny-all for clients) or service-role-only access.

---

### LUX-012 [P2] — "Export CSV" button has no handler

**Category:** UX / Functional
**Location:** `src/pages/AdminOrders.tsx:366-372`

**Description:** The `Export CSV` button has no `onClick` — clicking does nothing. Feature appears functional but is a dead button.

**Steps to reproduce:** Open Admin → Order Vault → click Export CSV → nothing happens.

**Expected:** Downloads a CSV of filtered orders.
**Actual:** No-op.

**Suggested fix:** Wire an export handler (client-side CSV build from the already-loaded filtered data, or a server endpoint).

---

### LUX-013 [P2] — `authHelper.ts` claims `getClaims()` but calls `getUser()`; `claims` is always null

**Category:** Code Debt
**Location:** `supabase/functions/_shared/authHelper.ts:77-137`

**Description:** The doc comment says "Use getClaims() instead of getUser()", but the code calls `supabase.auth.getUser(token)`. As a result `AuthResult.claims` is hardcoded `null` in every path, and the `active` flag on `user_roles` is never checked — so role checks built on this helper don't verify an account is active/not locked out.

**Steps to reproduce:** Inspect the return values of `validateAuth` — `claims` is always null.

**Expected:** Claims populated or the API/comment aligned; role checks include `active`.
**Actual:** Misleading dead field + missing active-flag check.

**Suggested fix:** Either call `auth.getUser` and drop the claims field, or fetch JWT claims and surface them; add an `active` check in `checkAdminRole`.

---

### LUX-014 [P2] — Phone OTP endpoints not bound to the authenticated user

**Category:** Security (weak ownership)
**Location:** `supabase/functions/send-phone-otp/index.ts`, `supabase/functions/verify-phone-otp/index.ts`

**Description:** `send-phone-otp` and `verify-phone-otp` are unauthenticated; OTP ownership is established only by possession of the code, with no session binding. Combined with LUX-004 this weakens account-recovery and 2FA-adjacent flows. (`verify-phone-otp` at least rate-limits 5/600s per phone.)

**Steps to reproduce:** Request an OTP for any phone without a session; verify it and (via `user_id`) affect any account.

**Expected:** Phone verification is tied to the authenticated user's session.
**Actual:** Unbound, sessionless OTP flow.

**Suggested fix:** Require a JWT; derive identity from the token; verify the phone belongs to the session user in both endpoints.

---

### LUX-015 [P3] — Dashboard stats load the entire orders table per request

**Category:** Performance
**Location:** `supabase/functions/get-dashboard-stats/index.ts:62-64`

**Description:** Aggregation (`totalRevenue`, `todayRevenue`, totals) is done in JS over `select("total_amount, created_at, status")` for **all** orders on every dashboard load. Cost grows linearly with order count and each staff user request scans the whole table (rate-limited per user, but still heavy).

**Steps to reproduce:** With a large `orders` table, profile `get-dashboard-stats`.

**Expected:** Aggregate in SQL (e.g., `count`, `sum`, `sum … filter`) with indexes.
**Actual:** Full-table select + in-memory reduce.

**Suggested fix:** Replace with `select('total_amount, created_at, status').gte('created_at', …)` windowed queries or a materialized summary, and add indexes on `orders.created_at`/`status`.

---

### LUX-016 [P3] — `newsletter-subscribe` CORS defaults to wildcard

**Category:** Security (hardening)
**Location:** `supabase/functions/newsletter-subscribe/index.ts:12`

**Description:** `ALLOWED_ORIGINS` falls back to `"*"` when unset, and every response reflects `Access-Control-Allow-Origin: *`. Harmless for the anonymous subscribe flow, but sets a permissive default pattern that could be copied into authed functions.

**Expected:** Restrict to known origins.
**Actual:** Wildcard fallback.

**Suggested fix:** Require `ALLOWED_ORIGINS` to be set in production; use `getCorsHeaders(origin)` consistently.

---

## Verified OK (spot-checks)

- `stripe-webhook` verifies the Stripe signature and rejects unverified requests (mandatory signature path).
- `stripe-checkout` is rate-limited and validates ownership of the cart before creating the Stripe session.
- `stripe_session_id` dedup prevents double charge/order creation on webhook replay.
- `security_audit_log` and `user_sessions` have RLS + service-role-only writes.
- `protect_profiles_auth_gate` trigger prevents clients from forging the stored gate value (but see LUX-005 for enforcement).
- `verify-phone-otp` rate-limits per phone (5/600s) — though unauthenticated (LUX-004).
- No committed secrets; `.env.local` gitignored.

---

## Prioritized Action Plan

| Priority | Findings | Suggested order |
|---|---|---|
| **1 — Do now** | LUX-001, LUX-002, LUX-003, LUX-004 | Restore password reset + eliminate stock-privilege and phone-verification exploits |
| **2 — This sprint** | LUX-005, LUX-007, LUX-008, LUX-009 | Server-side gate enforcement, admin-products GET, multi-role fix, review-notification auth |
| **3 — Next sprint** | LUX-006, LUX-010, LUX-011 | Add missing RPCs, tokenize unsubscribe, enable RLS on config tables |
| **4 — Backlog** | LUX-012, LUX-013, LUX-014, LUX-015, LUX-016 | Dead button, auth helper cleanup, phone ownership, dashboard aggregation, CORS hardening |

**Recommendation:** Re-run the dynamic tests (password-reset flow, multi-role admin access, unauthenticated RPC calls, direct API access while gated) against a deployed staging project after applying the P0 fixes to confirm each is closed. The existing `docs/AUDIT_REPORT.md` predates several of these fixes and should be reconciled against this report before closing issues.
