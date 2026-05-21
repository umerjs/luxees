ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_2fa_verified_at timestamptz;

COMMENT ON COLUMN public.profiles.last_2fa_verified_at IS
  'When the user last passed login 2FA; compared to auth.users last_sign_in_at per session.';
