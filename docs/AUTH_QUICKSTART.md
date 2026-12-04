# Auth Quickstart (Google + Supabase)

Use this when you want **Continue with Google** working quickly.

For full details, read `Google_Auth_Setup.md`.

## 1) Google Cloud

In `Google Auth Platform -> Clients` for your Web OAuth client:

- Authorized JavaScript origins:
  - `https://luxee-store.vercel.app`
  - `http://localhost:5000`
- Authorized redirect URI:
  - `https://sburayooxkrtspryhlhg.supabase.co/auth/v1/callback`

## 2) Supabase Provider

In `Authentication -> Providers -> Google`:

- Enable Google
- Paste Google Client ID
- Paste Google Client Secret

## 3) Supabase URL Configuration

In `Authentication -> URL Configuration`:

- Site URL:
  - `https://luxee-store.vercel.app`
- Additional Redirect URLs:
  - `https://luxee-store.vercel.app/auth`
  - `http://localhost:5000/auth`
  - `https://*-.vercel.app/auth`

## 4) Frontend Environment

Set:

```env
NEXT_PUBLIC_SUPABASE_URL=https://sburayooxkrtspryhlhg.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
NEXT_PUBLIC_SUPABASE_PROJECT_ID=sburayooxkrtspryhlhg
```

Recommended local sync from Vercel:

```bash
npm run env:sync
```

## 5) Smoke Test

- Open `/auth`
- Click Google
- Complete consent
- Confirm user is signed in and redirected back

## 6) If It Fails

- "redirect URL not allowed" -> Supabase Additional Redirect URLs mismatch
- "provider not enabled" -> Google provider disabled in Supabase
- callback error -> verify Google redirect URI points to Supabase `/auth/v1/callback`

## Security

- Never put Google Client Secret in frontend env files
- Never put server secrets in `NEXT_PUBLIC_*` variables
- If secret was ever exposed, rotate it in Google Cloud and update Supabase
