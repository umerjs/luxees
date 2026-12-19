# Continue with Google (Supabase) - Complete Setup Guide

> **When to read:** for full Google OAuth setup, validation, and troubleshooting
> **Read time:** 10-20 minutes

This guide is the single source of truth for enabling and validating **Continue with Google** in this project with Supabase Auth.

It is written for the current app implementation:

- UI button on `src/pages/Auth.tsx`
- OAuth flow and callback handling in `src/hooks/useAuthFlow.ts`
- Supabase browser client in `src/integrations/supabase/client.ts`

---

## 0) Prerequisites

Before starting, confirm you have:

- A Supabase project (this app uses `ystppjnzvfewdbydsayu`)
- A Google Cloud project (OAuth credentials created)
- Access to:
  - Supabase Dashboard
  - Google Cloud Console (Google Auth Platform)
  - Vercel project settings

---

## 1) Configure Google Cloud OAuth client

In **Google Cloud Console -> Google Auth Platform -> Clients**:

1. Create or open an OAuth client of type **Web application**
2. Set **Authorized JavaScript origins**:
   - `https://luxee-store.vercel.app`
   - `http://localhost:5000` (for local dev)
3. Set **Authorized redirect URIs**:
   - `https://ystppjnzvfewdbydsayu.supabase.co/auth/v1/callback`
4. Save and copy:
   - Client ID
   - Client Secret

Important:

- The redirect URI above must be exactly the Supabase callback URL.
- Do not add your app `/auth` route to Google redirect URIs. Google redirects to Supabase, and Supabase then redirects to your app.

---

## 2) Configure Google provider in Supabase

In **Supabase Dashboard -> Authentication -> Providers -> Google**:

1. Enable **Google** provider
2. Paste:
   - Google Client ID
   - Google Client Secret
3. Save changes

---

## 3) Configure Supabase URL settings (critical)

In **Supabase Dashboard -> Authentication -> URL Configuration**:

### Site URL

Set:

- `https://luxee-store.vercel.app`

### Additional Redirect URLs

Add all of these:

- `https://luxee-store.vercel.app/auth`
- `http://localhost:5000/auth`
- `https://*-.vercel.app/auth` (preview deployments)

Notes:

- Supabase requires `redirectTo` URLs to match allow-listed URLs.
- Use exact production URLs when possible; wildcard is fine for preview branches.

---

## 4) Confirm app-side OAuth behavior

The app already does the correct flow:

1. User clicks **Google** on `/auth`
2. App calls `supabase.auth.signInWithOAuth({ provider: "google" })`
3. `redirectTo` is set to `/auth?oauth=google` (+ optional `redirect` path)
4. Callback is handled by `handleOAuthCallback`
5. App enforces existing security steps:
   - account checks
   - 2FA challenge when enabled
   - clean error handling for OAuth callback failures

No additional code changes are required for basic Google login if dashboard config is correct.

---

## 5) Environment variables

Set these in local `.env` and in Vercel Project Environment Variables:

```env
VITE_SUPABASE_URL=https://ystppjnzvfewdbydsayu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
VITE_SUPABASE_PROJECT_ID=ystppjnzvfewdbydsayu
```

Do not place Google Client Secret in frontend env files.
Do not place server secrets (Stripe/Resend/Service keys) in `VITE_*` envs.

Pull frontend envs from Vercel into local `.env.local`:

```bash
npm run env:sync
```

---

## 6) Google consent screen and scopes

In **Google Auth Platform** configure:

- Audience (External/Internal as needed)
- Branding (app name, logo, support email, domain)
- Required scopes:
  - `openid`
  - `https://www.googleapis.com/auth/userinfo.email`
  - `https://www.googleapis.com/auth/userinfo.profile`

These are required for identity and email profile access.

---

## 7) Vercel deployment checklist

After any auth config change:

1. Confirm env vars are present in Vercel (Production + Preview as needed)
2. Redeploy frontend
3. Validate redirect URL entries still exist in Supabase
4. Validate Google OAuth client still includes your production origin

---

## 8) End-to-end validation tests

Run these tests in order:

1. **Happy path**
   - Open `/auth`
   - Click Google
   - Sign in
   - Confirm redirect to app and authenticated session

2. **Redirect path**
   - Open `/auth?redirect=/checkout`
   - Sign in with Google
   - Confirm user lands on `/checkout`

3. **2FA enabled user**
   - Use account with 2FA enabled
   - Confirm OTP challenge appears after Google callback

4. **Cancel/deny flow**
   - Cancel consent on Google screen
   - Confirm app shows clean error message and does not loop

5. **Preview deployment**
   - Test on a Vercel preview URL
   - Confirm Google login works and callback returns to preview URL `/auth`

---

## 9) Troubleshooting matrix

### Error: redirect URL not allowed

Cause:

- `redirectTo` URL missing in Supabase allow list

Fix:

- Add exact URL under Supabase Additional Redirect URLs
- Ensure protocol/domain/path exactly match

### Error: provider is not enabled

Cause:

- Google provider disabled in Supabase

Fix:

- Enable Google provider and save client credentials

### Error: OAuth callback failed

Cause:

- Google OAuth config mismatch, session not established, or callback query/hash error

Fix:

- Re-check Google redirect URI and Supabase provider config
- Re-run flow in incognito
- Ensure frontend uses correct Supabase project URL and key

### Works locally but fails on production

Cause:

- Missing production origin in Google console or wrong Site URL in Supabase

Fix:

- Add `https://luxee-store.vercel.app` as JS origin
- Set Site URL to production domain

### Works on production but fails on preview

Cause:

- Preview URL not included in Supabase redirect allow list

Fix:

- Add `https://*-.vercel.app/auth` to Additional Redirect URLs

---

## 10) Security best practices

- Treat OAuth Client Secret as confidential server-side credential
- If secret was shared publicly, rotate it immediately in Google Cloud and update Supabase
- Keep Site URL and redirect allow-list minimal and explicit
- Keep 2FA enabled for sensitive accounts

---

## 11) Known-good values for this project

- Supabase project ref: `ystppjnzvfewdbydsayu`
- Supabase callback URI: `https://ystppjnzvfewdbydsayu.supabase.co/auth/v1/callback`
- Production app URL: `https://luxee-store.vercel.app`
- Auth route: `/auth`
- Local dev URL: `http://localhost:5000`

---

## References

- [Supabase: Login with Google](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Supabase: Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
