# Google OAuth Setup — LUXEES

> **Last Updated:** May 30, 2026
> **Quick start:** See [AUTH_QUICKSTART.md](AUTH_QUICKSTART.md) for minimal setup
> **Prerequisites:** Google Cloud Platform account, Supabase project access

---

## Overview

LUXEES uses Google OAuth 2.0 (via Supabase Auth) for social login. The flow uses PKCE (Proof Key for Code Exchange) for secure authorization. Supabase acts as the OAuth proxy — Google redirects to Supabase's `/auth/v1/callback`, which exchanges the code for tokens and returns a Supabase JWT to the frontend.

---

## Step 1: Google Cloud Console Configuration

### Create OAuth 2.0 Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select or create a project
3. Navigate to **APIs & Services > Credentials**
4. Click **Create Credentials > OAuth 2.0 Client ID**
5. Choose **Web application** as application type

### Configure Authorized JavaScript Origins

Add these origins (URIs with no path):

```
https://luxee-store.vercel.app
http://localhost:5000
https://sburayooxkrtspryhlhg.supabase.co
```

### Configure Authorized Redirect URIs

Add these redirect URIs (pointing to Supabase, not your app):

```
https://sburayooxkrtspryhlhg.supabase.co/auth/v1/callback
```

> **Note:** The redirect URI must point to your Supabase project's `/auth/v1/callback` endpoint — NOT your frontend URL. Supabase handles the OAuth code exchange.

### Save Credentials

After creation, save:

- **Client ID** (e.g., `123456789-xxxxx.apps.googleusercontent.com`)
- **Client Secret** (keep confidential!)

---

## Step 2: Supabase Configuration

### Enable Google Provider

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard/project/sburayooxkrtspryhlhg)
2. Navigate to **Authentication > Providers**
3. Find **Google** and toggle **Enable**
4. Paste the **Client ID** and **Client Secret** from Google Cloud

### Configure Site URL

In **Authentication > URL Configuration**:

| Setting       | Value                                 |
| ------------- | ------------------------------------- |
| Site URL      | `https://luxee-store.vercel.app`      |
| Redirect URLs | `https://luxee-store.vercel.app/auth` |
|               | `http://localhost:5000/auth`          |
|               | `https://*-.vercel.app/auth`          |

The wildcard `https://*-.vercel.app/auth` ensures preview deployments also work.

---

## Step 3: Frontend Environment Variables

Ensure these variables are set (in `.env.local` or Vercel):

```env
NEXT_PUBLIC_SUPABASE_URL=https://sburayooxkrtspryhlhg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_SUPABASE_PROJECT_ID=sburayooxkrtspryhlhg
```

Sync from Vercel if already configured:

```bash
npm run env:sync
```

---

## Step 4: How Google Sign-In Works

### Frontend Trigger

The login screen is `src/legacy-pages/Auth.tsx`. It calls `handleGoogleSignIn` from `src/features/auth/hooks/useAuthFlow.ts`, which applies the login rate limit, saves the sanitized internal redirect, and starts Supabase Google OAuth with `/auth` as the callback URL. The Supabase client completes the PKCE exchange; `handleOAuthCallback` verifies the resulting session and completes navigation.

### OAuth Flow (PKCE)

```
1. User clicks "Continue with Google" on /auth page
2. Frontend generates code_verifier + code_challenge
3. Redirects to Google consent screen
4. User grants permission
5. Google redirects to Supabase /auth/v1/callback
6. Supabase exchanges auth code + code_verifier for tokens
7. Supabase creates/updates user in auth.users
8. Generates Supabase JWT and redirects back to frontend
9. AuthContext detects session, user is signed in
10. resolve-auth-gate runs to handle email verification / 2FA gate
```

### Auth Gate Handling for Google Users

The `resolve-auth-gate` edge function (in `supabase/functions/resolve-auth-gate/`) checks if the user authenticated via Google using `isGoogleAuthUser()` from `_shared/authProviders.ts`. Google-authenticated users:

- **Skip email verification** — Google already verified the email
- **May still need 2FA** — If `user_2fa_settings.enabled = true`
- Proceed through the gate: `none -> [skip email_verify] -> two_factor? -> complete`

---

## Step 5: Troubleshooting

### "redirect_uri_mismatch" Error

**Cause:** The redirect URI in Google Cloud doesn't match what Supabase sent.

**Fix:** Ensure the exact URI `https://sburayooxkrtspryhlhg.supabase.co/auth/v1/callback` is listed in Google Cloud Console > Authorized Redirect URIs.

### "provider not enabled" Error

**Cause:** Google provider is disabled in Supabase.

**Fix:** Go to Supabase Dashboard > Authentication > Providers > Google and toggle Enable.

### Callback Error After Login

**Cause:** The Supabase redirect URL doesn't match the frontend's expected redirect.

**Fix:** Add the frontend URL to Supabase's Additional Redirect URLs:

```
https://luxee-store.vercel.app/auth
http://localhost:5000/auth
```

### User Email Not Showing

**Cause:** Google's email scope not requested or user denied email access.

**Fix:** Ensure `email` and `profile` scopes are included. In Supabase provider settings, the scopes are configured automatically. Users must grant email access during consent.

---

## Security Notes

- **Never** put the Google Client Secret in frontend environment variables
- `NEXT_PUBLIC_*` variables are exposed to the browser — use them only for the Client ID (public)
- The Client Secret should only live in Supabase's provider configuration
- If a secret is exposed, rotate it immediately in Google Cloud Console and update Supabase

---

## Detecting Google Auth Users

The codebase uses `_shared/authProviders.ts` to detect Google-authenticated users:

```typescript
// supabase/functions/_shared/authProviders.ts
export function isGoogleAuthUser(user: User): boolean {
  return (
    user.app_metadata?.provider === "google" ||
    user.identities?.some((id) => id.provider === "google") ||
    false
  );
}
```

This is used by:

- `resolve-auth-gate` — skip email verification for Google users
- `send-email-verification` — block email verification for Google users

---

## Related Files

| File                                                  | Purpose                                    |
| ----------------------------------------------------- | ------------------------------------------ |
| `src/legacy-pages/Auth.tsx`                           | Login screen and Google sign-in UI         |
| `src/features/auth/hooks/useAuthFlow.ts`              | OAuth initialization and callback handling |
| `src/app/providers/AuthContext.tsx`                   | Auth session, role, and gate state         |
| `supabase/functions/resolve-auth-gate/index.ts`       | Auth gate resolution                       |
| `supabase/functions/_shared/authProviders.ts`         | Google user detection                      |
| `supabase/functions/send-email-verification/index.ts` | Email verification flow                    |
| `supabase/config.toml`                                | Edge function JWT verification settings    |
