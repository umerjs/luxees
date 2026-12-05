# Aap ke karne wale kaam (Manual Tasks)

Production live hai: https://luxee-store.vercel.app (build, database, env sab theek).
Neeche woh kaam hain jo abhi baqi hain. Upar wale sab se zaroori hain.

---

## 1. Supabase edge functions deploy karein — ZAROORI

Naye Supabase project (`luxee-next`) par 38 mein se sirf 1 function deployed hai.
In ke baghair **customer sign-up (email OTP), 2FA, password reset, checkout,
admin users, dashboard stats** kaam nahi karenge.

```bash
npx supabase functions deploy
```

Check karein: `npx supabase functions list` mein 38 functions hone chahiye.

## 2. Pehla Admin account banayein — ZAROORI

1. https://luxee-store.vercel.app/admin/auth kholein
2. "Create your store" form bharein (yeh pehla account Admin banega)
3. Store onboarding (naam, email, address, social, payments) poori karein

> Note: Agar Supabase Auth mein "Confirm email" on hai to pehle email confirm
> karni hogi, phir `/admin/auth` par sign in.

## 3. Supabase Auth URLs set karein — ZAROORI

Supabase Dashboard → `luxee-next` → Authentication → URL Configuration:

- **Site URL:** `https://luxee-store.vercel.app`
- **Redirect URLs:** `https://luxee-store.vercel.app/**`

Is ke baghair Google login aur password-reset links galat jagah jayenge.
Google login use karna hai to naye project mein Google provider bhi set karein
(`docs/Google_Auth_Setup.md` dekhein).

## 4. Baqi Supabase secrets (jo features use karne hon)

```bash
# Stripe card payments
npx supabase secrets set STRIPE_SECRET_KEY=... STRIPE_WEBHOOK_SECRET=...

# Phone OTP (SMS)
npx supabase secrets set TWILIO_ACCOUNT_SID=... TWILIO_AUTH_TOKEN=... TWILIO_FROM_NUMBER=...

# Checkout aur abandoned-cart functions ke beech internal calls (koi bhi lamba random string)
npx supabase secrets set INTERNAL_FUNCTION_SECRET=<random-string>
```

Pehle se set hain: `RESEND_API_KEY`, `CLOUDINARY_*`, `UPSTASH_*`, `SENTRY_DSN`, `SITE_URL`.

## 5. Vercel se purane project ke vars hatayein (safai)

Yeh 11 vars purane Supabase project (`fkdhgkchabattbehzupp`) ke hain; app inhe
use nahi karti. Vercel Dashboard → luxee-store → Settings → Environment
Variables se delete karein (Production + Preview):

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`,
`SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `POSTGRES_URL`,
`POSTGRES_URL_NON_POOLING`, `POSTGRES_USER`, `POSTGRES_PASSWORD`,
`POSTGRES_HOST`, `POSTGRES_DATABASE`

Agar Vercel → Integrations mein purani Supabase integration lagi hai to use
disconnect karein, warna yeh vars wapas aa sakte hain.

## 6. Ek purani deployment delete karein (security)

`luxee-store-h972x7pr2-umers-projects-7c8921c4.vercel.app` wali (failed)
deployment ke source mein local `.env` upload ho gayi thi (ab `.vercelignore`
is ko rokta hai). Yeh private hai, phir bhi delete kar dein:

```bash
npx vercel remove luxee-store-h972x7pr2-umers-projects-7c8921c4.vercel.app
```

## 7. Optional

- `CACHE_INVALIDATION_SECRET` (cache invalidate API ke liye) aur
  `UPSTASH_REDIS_SHARDS` — local `.env` mein khali hain; zaroorat ho to value
  bana kar `.env` aur Vercel dono mein daalein.
- `supabase/migrations/20261204075502_cleanup_duplicate_indexes_and_baseline_seed.sql`
  Supabase history mein pending hai. `supabase db push` chalane se pehle dekh
  lein ke yeh chahiye ya nahi.
- Vercel CLI purani hai: `npm i -g vercel@latest`
