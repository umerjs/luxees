# Hardcoded Content Audit — luxees

Read-only audit (no code changes). Goal: find every hardcoded content string that a non-technical store admin would want to edit without a developer, and that should instead live in Supabase.

Scope: every `.ts` / `.tsx` / `.html` file in the repo — 288 `src/` files, 39 `supabase/functions/` files (+ `_shared/`), ~80 `supabase/migrations/`, and `index.html`.

Categories used: **Branding** · **Marketing copy** · **Legal text** · **Structured content array** · **SEO metadata** · **Config (pricing/rules)** · **Email content** · **Security/other**.

Exclusions (not flagged): UI microcopy (buttons, form labels/placeholders, admin labels, loading/empty states, toasts, aria-labels), app-logic/technical strings.

Decision test applied per finding: *"would a non-technical store admin want to change this without a developer?"*

---

## 1. Store-wide brand/config source of truth

**`src/app/providers/StoreSettingsContext.tsx`**
- `:34–49` — Hardcoded fallbacks: `store_name: "Luxee Store"`, `support_email: "support@luxee.store"`, `sender_email: "onboarding@resend.dev"`, `footer_description`, `social_*` links, `store_phone: ""`, `store_address: ""`.
  - Category: Branding / Config
  - Recommendation: keep only as non-crashing fallbacks; source of truth is `store_settings` table (seeded in migration `20260611000002`). Note drift: DB seed uses `'LUXEE'` (all caps) while code fallbacks use `'Luxee Store'`.

**Drift summary (canonical brand strings):**
| Source                                        | Name              | Email                                      |
| --------------------------------------------- | ----------------- | ------------------------------------------ |
| `store_settings` seed (20260611000002)        | `LUXEE`           | `support@luxee.store`                      |
| `StoreSettingsContext` / email code fallbacks | `Luxee Store`     | `onboarding@resend.dev`                    |
| `send-review-notification`                    | `LUXE`            | `noreply@luxe.com` (wrong domain)          |
| Legacy `_templates/*.tsx`                     | `Luxurious Store` | `support@luxuriousstore.com` (old project) |

Recommendation: one canonical name/email source (`store_settings`) feeding all code; delete legacy `send-order-confirmation/_templates/*.tsx`.

---

## 2. Homepage & marketing layer

**`src/pages/Index.tsx`** — various sections driven by hardcoded copy (heading/feature arrays). Review section-by-section; several sub-components covered below.
- Category: Marketing copy

**`src/shared/ui/PromoSilder.tsx` / `src/shared/ui/PromoBannerSlider.tsx`** — `defaultPromos` array hardcoded (titles/copy/CTAs). `sale_banners` + `advertisements` tables already exist but the slider does not read them.
- Category: Structured content array — duplicate (`sale_banners` exists)
- Recommendation: render from `sale_banners`/`advertisements`.

**`src/shared/ui/HomeTrustBadges.tsx` / `src/shared/ui/TrustBadges.tsx`** — badges arrays (title/description/icon) hardcoded (e.g. free delivery, secure checkout, COD, returns).
- Category: Structured content array / Marketing copy
- Recommendation: settings/table-driven.

**`src/shared/ui/NewsletterPopup.tsx`** — `PERKS` array and headline copy hardcoded.
- Category: Marketing copy / Structured content array

**`src/shared/ui/SaleCountdown.tsx:47`** — `"Sale ends in"` heading.
- Category: Marketing copy (minor)

**`src/features/products/components/BestDeals.tsx:44–45, 66–67`** — `"Best Deals"` heading, `"Biggest savings right now"` subcopy.
- Category: Marketing copy

**`src/pages/Sale.tsx` / `src/pages/NewArrivals.tsx`** — hero/headline/description copy hardcoded; `sale_banners` table exists but pages hardcode sale messaging.
- Category: Marketing copy — duplicate (`sale_banners` exists)

**`src/shared/ui/OptimizedImage.tsx:23–24`** — `FALLBACK_IMAGE` (inline SVG data-URI placeholder).
- Category: Config (minor)

**`src/shared/ui/loading.tsx:27`** — `>L<` monogram placeholder in page loader.
- Category: Branding (minor)

---

## 3. About / legal / support pages

**`src/pages/AboutUs.tsx`** — brand story paragraphs + `values` array hardcoded (values: title + description + icon).
- Category: Marketing copy / Structured content array

**`src/pages/Terms.tsx`** — full legal terms-of-service text written in JSX.
- Category: Legal text
- Recommendation: content table or CMS-managed markdown.

**`src/pages/PrivacyPolicy.tsx`** — full privacy policy text in JSX.
- Category: Legal text

**`src/pages/Returns.tsx`** — returns/refund policy text in JSX (also includes a `shippingOptions`-style array — confirm).
- Category: Legal text

**`src/pages/ShippingInfo.tsx`** — shipping policy text + `shippingOptions` array (method/price/eta). `shipping_methods` table exists but page hardcodes the array.
- Category: Legal text + Structured content array — duplicate (`shipping_methods` exists)

**`src/pages/Careers.tsx`** — careers page copy. `job_postings` table exists — confirm the page reads it vs hardcodes listings.
- Category: Marketing copy / duplicate check (`job_postings` exists)

**`src/pages/Contact.tsx`** — contact info / response-time copy; store contact details should come from `store_settings`.
- Category: Config

**`src/pages/SizeGuide.tsx`** — full size-guide tables/measurement copy in JSX.
- Category: Content (reference data)

**`src/pages/NotFound.tsx`** — 404 copy (branded).
- Category: Marketing copy (minor)

**`src/pages/TrackOrder.tsx`** — tracking-page copy (status steps). If a DB/API drives statuses, confirm no parallel hardcoded copy.
- Category: Marketing copy / check

**`src/pages/Unsubscribe.tsx`** — unsubscribe-page copy.
- Category: Marketing copy (minor)

---

## 4. Product pages & catalog

**`src/features/products/components/ProductRecommendations.tsx:48–73`** — `DEFAULT_TITLES` array (`"You May Also Like"`, `"Trending Now"`, etc.) used as fallback headings.
- Category: Structured content array / Marketing copy

**`src/features/products/components/QuickView.tsx:28`** — hardcoded `sizes` array for size selection.
- Category: Structured content array
- Recommendation: derive from product/variant data.

**`src/features/products/hooks/useProductFilters.ts:9–18`** — `PRODUCT_SIZES` constant used for filter facet.
- Category: Structured content array

**`src/shared/components/SearchBar.tsx:34–46`** — `trendingSearches` and `popularCategories` arrays (search chips).
- Category: Structured content array / Marketing copy

**`src/data/karachi-areas.json`** — static list of Karachi areas used for COD/delivery location selection.
- Category: Structured content array (reference data)
- Recommendation: DB table or settings-driven; could be managed by admin.

**`src/shared/lib/structuredData.ts:127,131`** — `"Premium ${product.name}"` and `"LUXEE"` brand hardcoded in product JSON-LD; `:103` `baseUrl` = `https://luxurious-store.vercel.app` (old project URL).
- Category: SEO metadata + Config (stale URL)

**`src/shared/lib/structuredDataProduct.ts:11`** — default brand `"LUXEE"`.
- Category: SEO metadata

---

## 5. Cart & checkout

**`src/pages/Cart.tsx`** — `:46–49, 62–68` SEO/title strings; `:280–283` `"Your Collection"`-style empty-state copy; `:289–294` perks copy (free delivery over PKR 5,000, secure encryption).
- Category: Marketing copy / Config (threshold "over PKR 5,000" duplicated in copy)
- Recommendation: threshold from `store_settings`; copy from content table.

**`src/pages/Checkout.tsx:146–149`** — SEO strings.
- Category: SEO metadata (minor)

**`src/features/checkout/components/PaymentMethod.tsx:85–146`** — payment method labels + marketing copy (`"Cash on Delivery"` / `"Digital Payment"` descriptions). `payment_methods` table exists (seeded in `20260204183000`) — confirm component reads it vs hardcodes.
- Category: Marketing copy / Config — duplicate check (`payment_methods` exists)

**`src/features/checkout/components/OrderSummary.tsx:178`** — `"GST (17%)"` label hardcoded.
- Category: Config (tax label)

**`src/features/checkout/hooks/useCheckout.ts:28`** — `const TAX_RATE = 0.17;` (17% GST in client code; backend uses `tax_rate 0`).
- Category: Config (tax rate) — inconsistent with backend
- Recommendation: single `tax_rate` source in `store_settings` (seed currently `0`).

**`src/features/checkout/hooks/useCheckout.ts:119–129`** — fallback shipping options `{ id: "standard", name: "Standard Delivery", ... }`.
- Category: Config — duplicate (`shipping_methods` exists)

**`src/features/checkout/components/ShippingAddress.tsx`** — shipping-form copy (fields/labels are excluded; any marketing/legal copy flagged). Confirm no hardcoded address-validation copy of business nature.

---

## 6. Admin panel

**`src/features/admin/pages/AdminInventory.tsx:37`** — `const LOW_STOCK_THRESHOLD = 20;`.
- Category: Config (threshold)
- Recommendation: `store_settings` key `low_stock_threshold`. Note inconsistency: `admin-inventory` edge function uses `<= 20`, `get-dashboard-stats` uses `<= 10`.

**`src/features/admin/components/settings/StoreSettings.tsx:35–45, 67–76`** — fallback values `"Luxee Store"`, `"support@luxee.com"`, `"PKR"` for settings form.
- Category: Branding / Config (minor; also `luxee.com` ≠ `luxee.store`)

**`src/features/admin/components/settings/PaymentSettings.tsx:130–197`** — payment method descriptions / COD copy.
- Category: Marketing copy / Config

**`src/features/admin/components/ProductDialog.tsx:561,583`** — `"Original Price (PKR)"` / `"Sale Price (PKR)"` field labels with currency hardcoded.
- Category: Config (currency) — excluded as UI microcopy unless currency is baked into content

**`src/shared/components/layouts/AdminLayout.tsx` / `EmployeeLayout.tsx`** — layout footer/menu copy; confirm any branding strings.

**`src/features/admin/components/...NotificationPreferences.tsx`** — notification preference labels/copy; confirm.

All other Admin pages (22 audited) — no findings (DB-driven CRUD UI).

---

## 7. Auth / account / misc pages

**`src/pages/BlogPost.tsx:13–15`** — `SITE_URL`, `PUBLISHER_NAME`, `PUBLISHER_LOGO` constants for blog JSON-LD.
- Category: SEO metadata / Config

**`src/shared/lib/orderEmails.ts:35–38`** — hardcoded email subject/body strings. `email_templates` table exists.
- Category: Email content — duplicate (`email_templates` exists)

**`src/shared/ui/BlogPostSchema.tsx:24,44`** — `PUBLISHER_NAME` / logo fallbacks.
- Category: SEO metadata

**`src/shared/ui/Breadcrumbs.tsx:26,35`** — `"Home"` / `"Products"` static crumb labels.
- Category: Marketing copy (minor)

**`src/shared/ui/SocialShare.tsx:42,64`** — share labels/copy.
- Category: Marketing copy (minor)

**`src/shared/ui/StatusBadge.tsx:21–66`** — order/return status label mapping (e.g. `pending`, `shipped`, etc. → display text).
- Category: Config (status labels)
- Recommendation: single label source; fine as-is if purely presentational.

**`src/pages/FAQ.tsx`** — hardcoded `faqs` array (Q&A). `faq_categories`/`faq_items` tables exist but the page does not read them.
- Category: Structured content array — duplicate (`faq_categories`/`faq_items` exist)
- Recommendation: render from tables.

**`src/pages/Blog.tsx`** — DB-driven from `blog_posts` (OK, no findings).

**`src/shared/ui/SEOHead.tsx`** — `DEFAULT_IMAGE` (Cloudinary marketing image URL) and default title/description fallbacks.
- Category: SEO metadata / Config

**`src/shared/ui/AdvertisementPopup.tsx`** — DB-driven from `advertisements` (OK).

**`index.html`** — hardcoded `<title>`, meta description, OG tags. Note: client-rendered SPA — this file is the initial paint and DB values can't render here without SSR/prerender. Decision: acceptable to keep, or move to server-side headers.
- Category: SEO metadata

**`src/shared/lib/constants.ts`, `src/shared/lib/luxury.ts`, `src/shared/config/*`** — shared constants; audited, mostly technical; any brand/copy strings flagged within the components above.

---

## 8. Supabase edge functions

### `_shared/`
**`cors.ts:36`** — fallback origin `'https://luxee-store.vercel.app'` hardcoded.
- Category: Config (deployment URL) → env `ALLOWED_ORIGINS`.
- `:41–42` allow-headers/methods hardcoded (minor).

**`templates.ts`** — the big one:
- `:32` tagline `Excellence Defined` in header badge → Branding (store_settings `tagline`).
- `:48` footer copy `Where luxury meets your lifestyle. Every piece curated for the extraordinary.` → `footer_description` exists.
- `:51–53` footer links `Shop`/`Collection`/`Support` with `href="#"` → Config/links.
- `:57` `© ${year} ${storeName}. Designed for the discerning individual.` → footer text.
- `:59` `Preference Center` → `/unsubscribe` (relative) → Config.
- `:69–248` `fallbackTemplates` — 11 full email subjects+bodies duplicating `email_templates` seeds. OK as fallback but must stay in sync with migration `20260123154107`.
- **No `Password Reset` entry** → `renderEmail("Password Reset")` throws (see `send-password-reset`).
- `:262` storeName fallback `"Store"`; `:263–264` senderEmail fallback `""` → broken Resend `from`.
- `:325` `renderSimpleEmail` header `Message from ${storeName}`.

**`phone.ts`** — PK phone normalization; hardcoded Jazz/Zong/Telenor/Ufone operator prefixes.
- Category: Config/locale

**`rateLimit.ts:20–40`** — `RATE_LIMITS` tiers; `:43–45` `REDIS_FAILURE_THRESHOLD=3`, `REDIS_RECOVERY_WINDOW_MS=60000`.
- Category: Config

**`redis.ts`** — `withCache` default TTL 300.
- Category: Config (minor)

### Functions
**`checkout/index.ts`**
- `:418` `let shipping_cost = 9.99;` → `shipping_methods`/settings.
- `:429–430` free shipping `subtotal > 100` → settings threshold.
- `:433` `const tax_rate = 0.08;` — code ignores seeded `tax_rate 0` from `store_settings`.

**`stripe-checkout/index.ts`**
- `:186,209` `currency: "pkr"` → `store_settings.currency`.
- `:238` `allowed_countries: ["PK"]` → Config.

**`send-order-confirmation/index.ts`**
- `:113` `storeName = settingsMap.store_name || "Luxee Store"`; `:114` senderEmail `|| "onboarding@resend.dev"`.
- `:144–353` template names passed to `renderEmail` all map to seeded `email_templates` — OK.
- **Legacy `_templates/*.tsx`** (`order-confirmation.tsx:222`, `order-shipped.tsx:99`, `order-delivered.tsx:96`, `welcome.tsx:102`) — dead code with old branding `Luxurious Store`, `support@luxuriousstore.com`, `https://luxurious-store.vercel.app`. Delete.

**`send-welcome-email/index.ts:69`** — uses DB template (OK); hardcoded `"*"` CORS in response (minor).

**`send-contact-email/index.ts`**
- `:197` `to: ["delivered@resend.dev"]` — admin notification to a test inbox → `store_settings.support_email`.
- `:244` subject `` `We've received your message - ${storeName}` `` → DB template.
- `:259` body `Thank you for contacting Luxee Store...` → DB template.

**`send-bulk-email/index.ts:131–135`** — `storeName || 'Luxee Store'`, sender fallback, `renderSimpleEmail` wrapper.

**`send-password-reset/index.ts:183`** — `renderEmail(supabase, "Password Reset", ...)` — template exists in NEITHER DB seed NOR `fallbackTemplates` → **emails fail**. Seed + fallback required.

**`send-phone-otp/index.ts:90`** — SMS body `` `Your Luxee verification code is: ${code}. Valid for 10 minutes. ...` `` — hardcoded brand + copy; `:requests 3/window 600` rate config.

**`send-review-notification/index.ts`**
- `:90,129` `© 2026 LUXE. All rights reserved.` — hardcoded brand + stale year.
- `:144` `from: "Luxee <noreply@luxe.com>"` — wrong domain.
- Full HTML email built inline, bypassing `email_templates`.

**`send-lockout-notification/index.ts`**
- `:62` subject `🔒 Security Alert: Account Temporarily Locked`.
- `:44–58` `reasonText`/`securityTip` copy per reason.
- `:186` replaces `'Luxee Store'` but body uses `{{company_name}}` placeholder → **never substituted (bug)**.

**`abandoned-cart-reminder/index.ts:307`** — subject `"You left items in your cart! 🛒"` + inline body → DB template.

**`admin-inventory/index.ts:121,125`** — low-stock `<= 20` + `[Low Stock Alert]` title (inconsistent with dashboard `<= 10`).

**`get-dashboard-stats/index.ts:97,100`** — `lte("stock", 10)` + top-5 low stock.

**`newsletter-subscribe/index.ts:12`** — `ALLOWED_ORIGINS || ["*"]` wildcard fallback (security config).

**Config-rate functions** (minor, tune-at-deploy): `verify-phone-otp` (5/600), `check-otp-rate-limit` (MAX 3, window 15, block 60 + `"blocked for N minutes"` copy), `check-rate-limit` (MAX_ATTEMPTS 5), `get-recommendations` (limits 6/10/20, `is_featured` fallback), `get-products-cached` (TTL 300, cache-control), `newsletter-subscribe` (5/60).

**No findings** (auth/logic only): `stripe-webhook`, `send-email-verification`, `send-2fa-code`, `verify-*` family, `toggle-2fa`, `check-2fa-status`, `resolve-auth-gate`, `manage-employee-role`, `remove-admin-role`, `get-admin-users`, `hire-applicant`, `submit-job-application`, `verify-stripe-payment`, `admin-products`, `newsletter-unsubscribe`, `_shared/{authHelper,schemas,otp,errorHandler,withValidation,sentry,logger}`.

---

## 9. Migrations / DB seeds (target locations)

Content lives in the DB here — these are the **correct** homes for admin-editable content. Flagged only for review/cleanup:

- `20260101162629` — sample `sale_banners` rows incl. `"On Orders Over PKR 3000"` promo copy (admin should review/curate).
- `20260120210000` — `email_layouts` `'Luxee Master Layout'` embeds `https://luxee.store` and `© {{year}} Luxee Store`.
- `20260123154107` — six `email_templates` seeds with full HTML, `https://luxee-store.vercel.app/...` links, `© {{year}} Luxee Store`. Keep in sync with `fallbackTemplates`.
- `20260611000002` — key-value `store_settings` seeds: `store_name 'LUXEE'`, `support_email 'support@luxee.store'`, `sender_email 'onboarding@resend.dev'`, `footer_description 'Premium fashion for the modern lifestyle...'`, `social_* '#'`, `store_phone ''`, `store_address ''`, `cod_enabled 'true'`, `stripe_enabled 'true'`, `currency 'PKR'`. Empty phone/address + `#` socials = placeholder content admin must fill.
- `20260204183000` — superseded columnar `store_settings` (`'Luxee Store'`, `'PKR'`, `tax_rate 0`) + `payment_methods` seeds (`'Cash on Delivery'`, `'Stripe'` disabled).
- `20260203000004` — support-ticket demo seeds with hardcoded admin UUID `5a45818e-...` — remove/guard.
- `20260101124543` — hardcoded defaults `DEFAULT 5/15` etc. in rate-limit SQL functions.
- `20260123154515:16`, `20260124195338:33` — hardcoded project URL `https://ystppjnzvfewdbydsayu.supabase.co` in triggers.
- `20260522000000:7` vs `20260523000001:12` — conflicting 10MB vs 5MB file limits for `product-images`.
- `20260521000006:10` — auto-created category description `'Auto-created from existing product data'`.
- `20260224000000` — `require_2fa_for_admin DEFAULT TRUE` + `security_settings` seed (config).

---

## 10. Confirmed bugs / inconsistencies (action items, not just content)

1. **`send-password-reset` broken** — `"Password Reset"` template missing from DB seeds and `fallbackTemplates` → reset emails throw.
2. **`send-lockout-notification`** — replaces `'Luxee Store'` but body placeholder is `{{company_name}}` → never substituted.
3. **Tax inconsistency** — client `TAX_RATE = 0.17` (useCheckout.ts:28) + `"GST (17%)"` label vs backend `tax_rate = 0.08` (checkout:433) vs seeded `tax_rate 0`.
4. **Shipping inconsistency** — client fallback "Standard Delivery" vs backend `9.99`/free>100 vs `shipping_methods` table.
5. **Low-stock threshold** — `20` (AdminInventory.tsx / admin-inventory fn) vs `10` (get-dashboard-stats fn).
6. **Brand drift** — LUXEE / Luxee Store / Luxe Store / LUXE / Luxurious Store across DB seeds, code, legacy templates.
7. **Stale project URLs** — `luxurious-store.vercel.app` in structuredData.ts:103, legacy `_templates/*.tsx`, `ystppjnzvfewdbydsayu.supabase.co` in migrations; `noreply@luxe.com` wrong domain.
8. **Hardcoded years** — `© 2026 LUXE` in send-review-notification (goes stale).
9. **Test residue** — `delivered@resend.dev` admin recipient; `onboarding@resend.dev` default sender.

---

## Summary by category (counts approximate)

- **Email content** (biggest cluster): `templates.ts` fallbackTemplates + 8+ functions with inline subjects/bodies. Recommend: single source = `email_templates`, fallbacks only as safety net, delete legacy TSX.
- **Config (pricing/rules/thresholds)**: shipping (client + backend), tax, low-stock, rate limits, currency/country, free-shipping threshold.
- **Branding**: store name/tagline/footer/sender inconsistencies + 5-way brand drift.
- **Structured content arrays duplicating existing tables**: FAQ, FAQ-page, PromoBannerSlider, TrustBadges, ShippingInfo shippingOptions, PaymentMethod labels, karachi-areas, ProductRecommendations titles.
- **Legal text**: Terms, PrivacyPolicy, Returns, ShippingInfo full documents in JSX.
- **SEO metadata**: SEOHead, structuredData (×2), BlogPost, BlogPostSchema, index.html.

## Highest-value fixes (recommended order)
1. Centralize brand in `store_settings`; eliminate drift + wrong-domain sender + stale URLs.
2. Add missing `Password Reset` email template (fixes broken password reset).
3. Fix `{{company_name}}` substitution in lockout email.
4. Unify tax/shipping/low-stock config into `store_settings`/`shipping_methods`.
5. Move FAQ, promo banners, trust badges, legal pages to existing content tables.
6. Delete legacy `send-order-confirmation/_templates/*.tsx`.
