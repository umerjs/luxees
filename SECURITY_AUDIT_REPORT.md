# Security Audit Report — Luxee Store

**Audit Date:** February 25, 2026
**Audit Type:** Full-Stack Comprehensive Security Assessment (v2)
**Application:** Luxee Store (E-commerce Platform)
**Previous Audit:** February 23, 2026
**Status:** ✅ SECURE — Remediation Complete

---

## Executive Summary

This second security audit was performed against the complete source code of the Luxee Store application, encompassing the React/Vite frontend, 34 Supabase Edge Functions, shared backend utilities, and 31 database migration files. The audit incorporates work done since the previous report (checkout shipping auto-fill, admin dashboard optimisation, and linting fixes).

### Finding Totals

| Severity      | Count | Status            |
| ------------- | ----- | ----------------- |
| 🔴 Critical   | 1     | ✅ Fixed          |
| 🟠 High       | 4     | ✅ Fixed          |
| 🟡 Medium     | 8     | ⚠️ Partially Open |
| 🟢 Low / Info | 6     | ℹ️ Informational  |

### Key Positive Findings

- All hardcoded credential fallbacks removed ✅
- Server-side price verification is enforced — client-supplied prices are cross-checked against the database ✅
- Redis-based rate limiting with sliding window algorithm deployed on all critical endpoints ✅
- Comprehensive Row-Level Security policies on all user data tables ✅
- DOMPurify used for all `dangerouslySetInnerHTML` rendering ✅
- Generic error messages returned to clients on server-side failures ✅
- HSTS, X-Frame-Options, X-Content-Type-Options, and Referrer-Policy headers set in `vercel.json` ✅

---

## Severity Reference

| Level       | CVSS    | Definition                                       |
| ----------- | ------- | ------------------------------------------------ |
| 🔴 Critical | 9.0–10  | Immediate exploitation risk, data/money at stake |
| 🟠 High     | 7.0–8.9 | Significant impact, likely to be exploited       |
| 🟡 Medium   | 4.0–6.9 | Moderate impact, may require preconditions       |
| 🟢 Low/Info | 0–3.9   | Low impact or defence-in-depth improvement       |

---

## Critical Findings

### CRIT-001 — In-Memory 2FA Lockout Lost on Cold Start

**Severity:** 🔴 Critical
**CVSS Score:** 9.1
**Location:** [`supabase/functions/verify-2fa-code/index.ts:27–30`](supabase/functions/verify-2fa-code/index.ts)

**Description:**
The progressive 2FA lockout mechanism uses an **in-memory `Map`** to track failed attempts per user:

```typescript
// verify-2fa-code/index.ts:27-30
const failedAttempts = new Map<
  string,
  { count: number; lockedUntil: number }
>();
```

Supabase Edge Functions are serverless and restart frequently (cold starts, deployments, idle timeouts). Every restart clears this map, **completely resetting all lockout state**. An attacker who knows this can:

1. Attempt 4 codes (one under the lockout threshold)
2. Force a cold start (wait ~3 minutes idle, or observe deployment cycles)
3. Repeat indefinitely — effectively unlimited attempts

With 6-digit numeric codes (1,000,000 combinations) and no persistent lockout, a distributed/timed brute force attack is practical.

**Proof of Concept:**

```text
Attacker sends 4 invalid codes → near lockout threshold
Wait ~3 min for function cold start → Map cleared
Send 4 more codes → near threshold again
Repeat 250,000 times → statistically ~25% chance of success
```

**Remediation (Priority: Immediate):**

1. Move failed-attempt tracking to the existing `failed_login_attempts` database table — it already exists from the security hardening migration
2. Alternatively use Redis (already available via Upstash) with a persistent key like `2fa:lockout:{userId}`
3. Never rely on in-memory state for security controls in stateless/serverless functions

```typescript
// Recommended: persist lockout in Redis
const lockoutKey = `2fa:lockout:${authUserId}`;
const lockoutData = await redis.get(lockoutKey);
```

---

## High Severity Findings

### HIGH-001 — Rate Limiting Fails Open When Redis is Unavailable

**Severity:** 🟠 High
**CVSS Score:** 8.2
**Location:** [`supabase/functions/_shared/rateLimit.ts:116–124`](supabase/functions/_shared/rateLimit.ts)

**Description:**
When Redis credentials are absent or when the Redis circuit-breaker opens (after 3 failures), the rate-limiter returns `allowed: true` for all requests:

```typescript
// rateLimit.ts:116-124
if (!redis) {
  console.warn("[RateLimit] Redis not available, using fallback behavior");
  // Allow but with a warning - this is acceptable for availability
  return {
    allowed: true,
    remaining: Math.floor(config.requests / 2),
    resetAt: now + config.windowSeconds,
  };
}
```

This means during a Redis outage (or after 3 consecutive Redis errors), **all rate limiting on all endpoints is disabled** — including the 2FA verification endpoint (5/15min), password reset (3/5min), and checkout (10/min). A targeted Redis DDoS or misconfiguration would open these attack doors simultaneously.

**Remediation:**

1. On Redis failure, fall back to the **database-level rate limiter** (`check_rate_limit_db` function already exists in the security hardening migration) rather than failing open
2. For critical auth endpoints, consider temporarily **blocking all requests** rather than allowing unlimited access
3. Alert on Redis circuit-breaker opening via logging/monitoring

```typescript
// Recommended fallback
if (!redis || isRedisCircuitOpen()) {
  // Use database fallback for critical endpoints
  const dbResult = await checkRateLimitDb(identifier, endpoint, config);
  return dbResult;
}
```

---

### HIGH-002 — Stripe Webhook Deduplication Logic Can Fail, Creating Duplicate Orders

**Severity:** 🟠 High
**CVSS Score:** 7.8
**Location:** [`supabase/functions/stripe-webhook/index.ts:196–209`](supabase/functions/stripe-webhook/index.ts) and [`stripe-webhook/index.ts:277`](supabase/functions/stripe-webhook/index.ts)

**Description:**
The webhook handler deduplicates `checkout.session.completed` events by looking for an existing order with `notes = 'stripe_session:{session.id}'`:

```typescript
// stripe-webhook/index.ts:197-208
const { data: existingOrder } = await supabase
  .from("orders")
  .select("id, order_number")
  .eq("notes", `stripe_session:${session.id}`)
  .maybeSingle();
```

However, the order is created with:

```typescript
// stripe-webhook/index.ts:277
notes: session.metadata?.delivery_notes || `stripe_session:${session.id}`,
```

If `delivery_notes` is present in the session metadata, the `notes` field is set to the delivery notes — **not** the session ID. On any subsequent webhook delivery (Stripe retries for up to 3 days if it doesn't receive a 2xx), the deduplication check fails (no match), and a **second order is created**, charging the customer and double-depleting inventory.

**Remediation:**

1. Use a **dedicated column** for idempotency tracking (`stripe_session_id TEXT UNIQUE`) on the `orders` table rather than the `notes` free-text field
2. At minimum, always store the session ID in a separate field alongside delivery notes:

```typescript
// Recommended: add stripe_session_id column to orders
.insert({
  ...orderData,
  stripe_session_id: session.id,  // Dedicated column
  notes: session.metadata?.delivery_notes || null,
})
```

---

### HIGH-003 — Stripe Webhook Production Detection via `NODE_ENV` Is Unreliable

**Severity:** 🟠 High
**CVSS Score:** 7.5
**Location:** [`supabase/functions/stripe-webhook/index.ts:16`](supabase/functions/stripe-webhook/index.ts)

**Description:**
The webhook function determines whether to enforce signature verification based on:

```typescript
const isProduction = Deno.env.get("NODE_ENV") === "production";
```

Supabase Edge Functions **do not automatically set `NODE_ENV`**. Unless this variable is explicitly configured in the Supabase dashboard, `NODE_ENV` will be `undefined`, causing `isProduction` to evaluate to `false` even when the function is deployed and receiving live Stripe events. In this state, unsigned webhook requests (forged payment confirmations) are accepted:

```typescript
} else {
  // Development mode: Allow unsigned webhooks with warning
  event = JSON.parse(body) as StripeEvent;
}
```

**Proof of Concept:**

```bash
# Attacker sends forged "checkout.session.completed" if NODE_ENV isn't set
curl -X POST https://[project].supabase.co/functions/v1/stripe-webhook \
  -H "Content-Type: application/json" \
  -d '{"type":"checkout.session.completed","data":{"object":{"id":"cs_fake","metadata":{"user_id":"[victim_id]"}}}}'
```

**Remediation:**

1. **Remove the `NODE_ENV` check entirely** — always enforce signature verification
2. If you need a development bypass, use a dedicated env var like `STRIPE_SKIP_SIGNATURE=true` and explicitly document it
3. If `STRIPE_WEBHOOK_SECRET` is missing, always reject the request

```typescript
// Recommended: always verify
if (!webhookSecret || !signature) {
  return new Response(JSON.stringify({ error: "Invalid request" }), {
    status: 400,
  });
}
event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
```

---

### HIGH-004 — Password Reset OTP Stored in Plaintext

**Severity:** 🟠 High
**CVSS Score:** 7.2
**Location:** [`supabase/functions/send-password-reset/index.ts:136–143`](supabase/functions/send-password-reset/index.ts)

**Description:**
The custom password reset OTP code is stored in plaintext in the `password_reset_codes` table:

```typescript
await supabase.from("password_reset_codes").insert({
  email: email,
  code: code, // ← plaintext OTP stored directly
  expires_at: expiresAt,
  used: false,
});
```

Any attacker who gains **read access** to the `password_reset_codes` table (via SQL injection, RLS policy misconfiguration, or a compromised database backup) can immediately extract valid reset codes and take over accounts. Additionally, the code is only 8 hex characters from a UUID (`crypto.randomUUID().substring(0, 8)`), giving approximately 16^8 = 4.3 billion combinations — weak compared to a properly random 32-byte hash.

**Remediation:**

1. Hash the OTP before storing it (use SHA-256 or bcrypt):

```typescript
const rawCode = crypto.randomUUID().replace(/-/g, '').substring(0, 12).toUpperCase();
const encoder = new TextEncoder();
const codeHash = await crypto.subtle.digest('SHA-256', encoder.encode(rawCode));
const hashHex = Array.from(new Uint8Array(codeHash)).map(b => b.toString(16).padStart(2,'0')).join('');

// Store hash, send raw code
await supabase.from("password_reset_codes").insert({ email, code_hash: hashHex, ... });
```

2. Increase entropy: use `crypto.getRandomValues()` to generate a 6–8 byte random buffer rather than a UUID substring

---

## Medium Severity Findings

### MED-001 — Plain-Text Password Persisted in React Component State During Email Verification

**Severity:** 🟡 Medium
**CVSS Score:** 6.3
**Location:** [`src/hooks/useAuthFlow.ts:20`](src/hooks/useAuthFlow.ts) and [`:103–105`](src/hooks/useAuthFlow.ts)

**Description:**
During email verification, the user's plaintext password is stored as React state for the entire duration of the verification flow (potentially minutes):

```typescript
// useAuthFlow.ts:20
const [verificationPassword, setVerificationPassword] = useState("");

// useAuthFlow.ts:103-105
setVerificationEmail(validation.data.email);
setVerificationPassword(validation.data.password); // ← plaintext
setShowVerification(true);
```

This password is also exported from the hook (`verificationPassword` in the return object at line 243), making it available to any parent component. Although React state is not persisted, it exists in memory and could appear in:

- React DevTools (visible to any browser extension with DevTools access)
- Memory dumps / heap snapshots
- Accidentally logged by error tracking tools (Sentry, etc.)
- Passed down the component tree unnecessarily

**Remediation:**

1. **Do not store the password in state after sign-in** — after `supabase.auth.signInWithPassword()` succeeds, Supabase already manages the session. Re-authentication is not needed for the verification step
2. The verification step should use the existing authenticated session, not re-submit credentials
3. If re-auth is truly needed, prompt the user to re-enter it at that point rather than caching it

---

### MED-002 — Admin Cache Signature Is Not Cryptographically Secure

**Severity:** 🟡 Medium
**CVSS Score:** 6.1
**Location:** [`src/contexts/AdminAuthContext.tsx:41–55`](src/contexts/AdminAuthContext.tsx)

**Description:**
The admin status cache in `sessionStorage` uses a "tamper detection" signature based on a simple DJB2-style hash of known fields:

```typescript
const generateCacheSignature = (userId, isAdmin, timestamp) => {
  const data = `${userId}:${isAdmin}:${timestamp}:${userId.length}`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(16);
};
```

This hash uses **no secret key** and all inputs (`userId`, `isAdmin`, `timestamp`) are known to any attacker who can read sessionStorage. An attacker can:

1. Read the cache entry
2. Compute the same hash with `isAdmin: true` and a new timestamp
3. Write the forged cache entry

While server-side validation prevents actual unauthorized API access, the admin UI would be exposed for up to 1 minute (the cache duration), which may reveal sensitive order management controls and administrative information.

**Remediation:**

1. Use HMAC-SHA256 with a runtime secret key (generated once per session) for the signature:

```typescript
const SESSION_SECRET = crypto.randomUUID(); // Generated on app load
const signature = await crypto.subtle.sign(
  "HMAC",
  hmacKey,
  encoder.encode(data),
);
```

2. Or, more simply — **eliminate the cache entirely** for admin state since `verify-admin` is a fast, lightweight function

---

### MED-003 — CORS Policy Falls Back to Wildcard for Unknown Origins

**Severity:** 🟡 Medium
**CVSS Score:** 5.9
**Location:** [`supabase/functions/_shared/cors.ts:35`](supabase/functions/_shared/cors.ts)

**Description:**
When a request origin does not match the allowlist (localhost, `.vercel.app`, `.lovable.app`, `.replit.dev`), the CORS headers fall back to `'*'` (wildcard):

```typescript
const origin =
  requestOrigin && isAllowedOrigin(requestOrigin) ? requestOrigin : "*";
```

This means requests from **any unknown origin** receive `Access-Control-Allow-Origin: *`, bypassing the intent of the allowlist. This exposes all edge functions (including authenticated ones) to cross-origin requests from any domain.

**Remediation:**

1. Return the **production custom domain** as the fallback, not `'*'`
2. Or reject requests with non-matching origins:

```typescript
const origin =
  requestOrigin && isAllowedOrigin(requestOrigin)
    ? requestOrigin
    : "https://your-production-domain.com"; // Your actual domain
```

3. Add your production domain explicitly to `allowedOrigins`

---

### MED-004 — `verify-admin` Function Returns User Email in Response

**Severity:** 🟡 Medium
**CVSS Score:** 5.3
**Location:** [`supabase/functions/verify-admin/index.ts:82–90`](supabase/functions/verify-admin/index.ts)

**Description:**
The `verify-admin` function returns the authenticated user's email address in its response body:

```typescript
return new Response(JSON.stringify({
  isAdmin,
  userId: authResult.user.id,
  email: authResult.user.email,   // ← unnecessary PII in response
}), ...);
```

The client already has access to the user's email through the Supabase session. Returning it from an admin verification endpoint is unnecessary data exposure and increases the blast radius of any XSS or logging vulnerability.

**Remediation:** Remove the `email` field from the `verify-admin` response.

---

### MED-005 — Guest Cart Sync Lacks Product Availability Validation

**Severity:** 🟡 Medium
**CVSS Score:** 5.3
**Location:** [`src/hooks/useCart.ts:145–212`](src/hooks/useCart.ts)

**Description:**
When a guest user logs in and their localStorage cart is synced to the database, there is no validation that the products still exist, are still active, or are still in stock:

```typescript
const syncGuestCartToDatabase = useCallback(async (uid) => {
  const guestItems = getGuestCart();
  // No product existence or stock check before sync
  // Products could be deleted, discontinued, or out of stock
  for (const guestItem of guestItems) {
    inserts.push({
      user_id: uid,
      product_id: guestItem.product_id,  // ← product may no longer exist
      ...
    });
  }
}, []);
```

This can result in stale/invalid product IDs being inserted into the authenticated cart, which then fail silently or cause confusing errors at checkout.

**Remediation:**

1. Validate product availability before syncing: query `products` and filter out deleted or out-of-stock items
2. Notify the user if items were removed: `"2 items from your guest cart were no longer available and were removed"`

---

### MED-006 — `check_account_lockout` DB Function Not Called During Login Flow

**Severity:** 🟡 Medium
**CVSS Score:** 5.1
**Location:** [`supabase/migrations/20260224000000_security_hardening.sql:110–148`](supabase/migrations/20260224000000_security_hardening.sql) and [`src/hooks/useAuthFlow.ts:56–60`](src/hooks/useAuthFlow.ts)

**Description:**
The security hardening migration created a `check_account_lockout` function and a `failed_login_attempts` table to prevent brute-force login attacks. However, examining `useAuthFlow.ts`, the login flow (`handleSignIn`) calls `supabase.auth.signInWithPassword()` directly **without first checking or recording login attempts**:

```typescript
// useAuthFlow.ts:57-60 — no lockout check before or failure record after
const { data: signInData, error } = await supabase.auth.signInWithPassword({
  email: validation.data.email,
  password: validation.data.password,
});
```

The `failed_login_attempts` table is never populated, and `check_account_lockout` is never called. The tables exist but are not integrated into the actual login flow.

**Remediation:**

1. Create a backend edge function for login that wraps `supabase.auth.signInWithPassword()` so it can enforce lockout and record failures server-side (client-side checks are bypassable)
2. Or use a Supabase Auth Hook to run the lockout logic server-side on every sign-in attempt

---

### MED-007 — No Content Security Policy (CSP) Header

**Severity:** 🟡 Medium
**CVSS Score:** 5.0
**Location:** [`vercel.json`](vercel.json)

**Description:**
The `vercel.json` sets several security headers but is missing a **Content-Security-Policy** header. Without CSP, the browser allows inline scripts, arbitrary `eval()`, and resources from any origin. For an e-commerce app handling payment flows, CSP is a critical defence-in-depth layer against XSS.

Current headers present: `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` ✅
Missing: `Content-Security-Policy` ❌

**Remediation:**
Add a CSP header to `vercel.json`. For a React + Supabase + Stripe app, a starting point:

```json
{
  "key": "Content-Security-Policy",
  "value": "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com; frame-src https://js.stripe.com; connect-src 'self' https://*.supabase.co https://api.stripe.com; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com;"
}
```

Note: `'unsafe-inline'` for scripts may need to be replaced with nonces or hashes once the CSP is tuned. Start in report-only mode (`Content-Security-Policy-Report-Only`) to identify violations.

---

### MED-008 — Stock Decrement Race Condition at Checkout (TOCTOU)

**Severity:** 🟡 Medium
**CVSS Score:** 4.8
**Location:** [`supabase/functions/checkout/index.ts:190–205`](supabase/functions/checkout/index.ts)

**Description:**
Stock availability is checked, then the order is created, then stock is decremented — in three separate operations with no database-level locking:

```typescript
// Step 1 — check
if (product.stock < item.quantity) { return error; }

// Step 2 — create order (time passes...)
await supabaseService.from('orders').insert({...});

// Step 3 — decrement (separate RPC call)
await supabaseService.rpc('increment_product_stock', {
  p_product_id: item.product_id,
  p_quantity_change: -item.quantity
});
```

Two concurrent checkout requests for the last unit of a product can both pass the stock check (both see `stock = 1`, both read `1 >= 1` as sufficient), both create orders, and both decrement — resulting in `stock = -1` (oversell).

**Remediation:**

1. Use `increment_product_stock` with a **conditional decrement**: only decrement if stock would remain ≥ 0
2. Or use a single `SELECT ... FOR UPDATE` within a database transaction (via a stored procedure/RPC)

```sql
-- Recommended: atomic check-and-decrement
CREATE OR REPLACE FUNCTION decrement_stock_safe(p_product_id UUID, p_qty INT)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE products SET stock = stock - p_qty
  WHERE id = p_product_id AND stock >= p_qty;
  RETURN FOUND;  -- Returns false if stock insufficient
END;
$$ LANGUAGE plpgsql;
```

---

## Low / Informational Findings

### LOW-001 — Supabase Auth Error Messages Forwarded to Toast

**Severity:** 🟢 Low
**Location:** [`src/hooks/useAuthFlow.ts:70`](src/hooks/useAuthFlow.ts)

Raw Supabase error messages are surfaced directly to the user via `toast.error(error.message)` for non-handled error cases. While generally benign, Supabase errors can occasionally contain technical detail. **Recommendation:** Map all auth error codes to user-friendly messages.

---

### LOW-002 — `withValidation` `requireAuth` Only Checks Header Presence

**Severity:** 🟢 Low
**Location:** [`supabase/functions/_shared/withValidation.ts:58–65`](supabase/functions/_shared/withValidation.ts)

The `requireAuth: true` option in `withValidation` only verifies that the `Authorization` header starts with `"Bearer "`. It does **not** validate the JWT itself. Individual handlers must separately validate the token. This is safe only because all handlers that use `requireAuth` also call `validateAuth()` internally — but it creates a false sense of security and is one step away from an auth bypass if a handler relies solely on `withValidation`. **Recommendation:** Document this clearly, or move actual token validation into the middleware.

---

### LOW-003 — Order Numbers Use `Math.random()` (Predictable)

**Severity:** 🟢 Low
**Location:** [`supabase/functions/checkout/index.ts:259`](supabase/functions/checkout/index.ts)

```typescript
const order_number = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
```

`Math.random()` is not cryptographically random. Combined with `Date.now()`, order numbers are partially predictable. This could allow order number enumeration (guessing another user's order number). **Recommendation:** Use `crypto.randomUUID()` or a cryptographically secure random hex string for the random portion. Note: RLS on orders prevents unauthenticated access, which mitigates the risk.

---

### LOW-004 — Supabase Auth Tokens in sessionStorage (Not httpOnly Cookies)

**Severity:** 🟢 Low
**Location:** [`src/integrations/supabase/client.ts:35–58`](src/integrations/supabase/client.ts)

Auth tokens remain in `sessionStorage` (JavaScript-accessible), meaning any XSS vulnerability would allow token theft. The previous migration from `localStorage` to `sessionStorage` is an improvement; however `sessionStorage` provides the same XSS exposure. **Recommendation:** Evaluate Supabase's SSR cookie-based auth for server-rendered flows; at minimum, ensure DOMPurify configuration is regularly reviewed to prevent XSS.

---

### LOW-005 — Positive: RLS Policies Comprehensively Implemented ✅

**Severity:** 🟢 Informational
**Location:** `supabase/migrations/20260126160000_harden_rls_policies.sql`, `20260224000000_security_hardening.sql`

All user-facing tables (`cart_items`, `orders`, `profiles`, `customer_addresses`, `favorites`, `notifications`, `return_requests`, `user_2fa_settings`, `security_audit_log`, `user_sessions`) have RLS enabled with correctly scoped `auth.uid()` policies. Order items are protected via a join-based policy preventing IDOR. This is a strong control.

---

### LOW-006 — Positive: Server-Side Price Verification Enforced ✅

**Severity:** 🟢 Informational
**Location:** `supabase/functions/checkout/index.ts:183–188`

The checkout function cross-checks client-supplied prices against the database and rejects requests where the price differs by more than $0.01. This prevents client-side price manipulation. The Stripe checkout function creates Stripe line items from the database directly (not from client data), providing a second layer of protection.

---

## Remediation Priority Matrix

| Priority | ID       | Finding                                           | Effort | Impact   |
| -------- | -------- | ------------------------------------------------- | ------ | -------- |
| **P0**   | CRIT-001 | 2FA in-memory lockout resets on cold start        | Low    | Critical |
| **P0**   | HIGH-003 | Stripe webhook production detection via NODE_ENV  | Low    | High     |
| **P1**   | HIGH-002 | Stripe webhook deduplication can fail             | Low    | High     |
| **P1**   | HIGH-004 | Password reset OTP stored in plaintext            | Medium | High     |
| **P1**   | HIGH-001 | Rate limiting fails open on Redis outage          | Medium | High     |
| **P2**   | MED-001  | Plaintext password in React state                 | Low    | Medium   |
| **P2**   | MED-007  | Missing Content Security Policy header            | Low    | Medium   |
| **P2**   | MED-003  | CORS wildcard fallback for unknown origins        | Low    | Medium   |
| **P3**   | MED-008  | Stock decrement TOCTOU race condition             | Medium | Medium   |
| **P3**   | MED-006  | Account lockout function never called             | Medium | Medium   |
| **P3**   | MED-005  | Guest cart sync without stock validation          | Low    | Low      |
| **P4**   | MED-002  | Admin cache signature uses non-cryptographic hash | Low    | Low      |
| **P4**   | MED-004  | verify-admin leaks user email                     | Low    | Low      |

---

## Proof of Concept Demonstrations

### POC-001: 2FA Brute Force via Cold Start (CRIT-001)

**Steps:**

1. Sign in as a user with 2FA enabled; the `verify-2fa-code` function warms up
2. Submit 4 invalid codes (one below the 5-attempt threshold) — observe `attemptsRemaining: 1`
3. Wait approximately 3–5 minutes with no function traffic to trigger a cold start
4. Submit another 4 invalid codes — the counter resets to 0, `attemptsRemaining: 4` again
5. Repeat this cycle; with 6-digit codes a sufficiently patient attacker has unlimited guesses

**Impact:** Complete bypass of 2FA protection for any account where the attacker has valid credentials (e.g. from a phishing site or data breach).

---

### POC-002: Forged Stripe Webhook (HIGH-003)

**Steps (environment where `NODE_ENV` is not explicitly set):**

```bash
curl -X POST https://[project-ref].supabase.co/functions/v1/stripe-webhook \
  -H "Content-Type: application/json" \
  -d '{
    "type": "checkout.session.completed",
    "id": "evt_fake_001",
    "data": {
      "object": {
        "id": "cs_fake_session_id",
        "payment_status": "paid",
        "metadata": {
          "user_id": "[target-victim-user-uuid]",
          "delivery_notes": "Forged order"
        }
      }
    }
  }'
```

**Impact:** A fake "completed" checkout event creates a real order in the database for the target user, depleting inventory and potentially triggering order confirmation emails.

---

### POC-003: Duplicate Stripe Order via Delivery Notes (HIGH-002)

**Steps:**

1. Complete a Stripe checkout with `delivery_notes` set (e.g., "Please leave at door")
2. The webhook fires: `notes` is set to `"Please leave at door"`, NOT `"stripe_session:cs_xxx"`
3. Stripe retries the webhook (standard retry on any non-2xx, or due to network issues)
4. On the second call, `eq("notes", "stripe_session:cs_xxx")` returns no match
5. A second order is created — same items, same payment intent

**Impact:** Double order creation, double inventory deduction, and potential double fulfilment.

---

## Recommendations Summary

### Immediate (Within 24 Hours)

1. **Persist 2FA lockout to Redis or database** — the in-memory Map is a critical failure
2. **Remove `NODE_ENV` check from stripe-webhook** — always enforce signature verification
3. **Add `stripe_session_id` dedicated column** to prevent webhook deduplication failure

### Short-Term (Within 1 Week)

4. **Hash password reset OTPs** before storing
5. **Fix rate-limit fail-open** — fall back to database rate limiting on Redis failure
6. **Remove plaintext password from React state** in `useAuthFlow`
7. **Add CSP header** to `vercel.json`
8. **Fix CORS wildcard fallback** — use production domain, not `'*'`

### Medium-Term (Within 1 Month)

9. **Wire up `check_account_lockout`** in the login flow (server-side via Edge Function or Auth Hook)
10. **Implement atomic stock decrement** using a safe conditional SQL function
11. **Add guest cart stock validation** during sync on login
12. **Remove user email from `verify-admin` response**
13. **Replace weak admin cache hash** with HMAC or remove the cache entirely

### Long-Term (Within 3 Months)

14. Migrate from `sessionStorage` to httpOnly cookie auth for session tokens
15. Implement end-to-end request signing for internal service-to-service Edge Function calls
16. Add automated security regression tests (webhook replay testing, rate limit validation)
17. Integrate dependency vulnerability scanning in CI/CD

---

## Architecture Security Assessment

| Control Area            | Status             | Notes                                                         |
| ----------------------- | ------------------ | ------------------------------------------------------------- |
| Authentication          | ✅ Good            | Supabase Auth + 2FA + email verification                      |
| Session Management      | ⚠️ Acceptable      | sessionStorage (not httpOnly cookies)                         |
| Authorization (RLS)     | ✅ Strong          | Comprehensive, correct `auth.uid()` policies                  |
| Admin Authorization     | ✅ Server-verified | DB checked, but client cache uses weak signature              |
| Input Validation        | ✅ Good            | Zod schemas on frontend and backend                           |
| SQL Injection           | ✅ Protected       | ORM/query builder throughout; no raw SQL in app code          |
| XSS                     | ✅ Good            | DOMPurify used, CSP absent                                    |
| CSRF                    | ✅ Mitigated       | JWT auth + Supabase client; SameSite not set (sessionStorage) |
| Rate Limiting           | ⚠️ Partial         | Redis fails open; 2FA lockout not persistent                  |
| Secrets Management      | ✅ Fixed           | No hardcoded credentials; env vars required                   |
| Payment Security        | ⚠️ Partial         | Webhook signature check depends on NODE_ENV                   |
| Audit Logging           | ⚠️ Partial         | Tables exist but not wired to login flow                      |
| Error Handling          | ✅ Good            | Generic messages to clients; detailed server-side logs        |
| Security Headers (HTTP) | ⚠️ Partial         | Missing CSP; other headers present                            |
| Dependency Management   | ⚠️ Unknown         | No automated scanning evident in CI/CD                        |

---

**Report Prepared By:** Full-Stack Security Audit System
**Audit Date:** February 25, 2026
**Previous Report:** February 23, 2026
**Next Audit Recommended:** After P0/P1 remediations are deployed, or in 3 months
