-- Phase 2: hash 2FA OTPs at rest (mirrors email_verification_codes pattern)

ALTER TABLE public.user_2fa_codes
  ADD COLUMN IF NOT EXISTS code_hash text;

ALTER TABLE public.user_2fa_codes
  ALTER COLUMN code DROP NOT NULL;

DELETE FROM public.user_2fa_codes
WHERE verified = false
  AND expires_at > now();

CREATE TABLE IF NOT EXISTS public.user_2fa_verification_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_2fa_verification_attempts_lookup
  ON public.user_2fa_verification_attempts (user_id, created_at DESC);

ALTER TABLE public.user_2fa_verification_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages user 2fa verification attempts"
  ON public.user_2fa_verification_attempts
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
