-- Phase 1 gap: allow skipping address onboarding without trapping users on complete gate
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS skip_onboarding boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.profiles.skip_onboarding IS
  'User opted out of address onboarding; resolve-auth-gate will not set complete gate.';

-- Phase 2: OTP at-rest hashing + verify attempt tracking
ALTER TABLE public.email_verification_codes
  ALTER COLUMN code TYPE text;

-- Drop in-flight plaintext OTPs (safe cutover — users re-request after deploy)
DELETE FROM public.email_verification_codes
WHERE verified = false
  AND expires_at > now();

CREATE TABLE IF NOT EXISTS public.email_verification_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_verification_attempts_lookup
  ON public.email_verification_attempts (email, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_email_verification_codes_email_expires
  ON public.email_verification_codes (email, expires_at DESC);

ALTER TABLE public.email_verification_attempts ENABLE ROW LEVEL SECURITY;

-- Edge functions use service role; no client read/write on attempt rows
CREATE POLICY "Service role manages email verification attempts"
  ON public.email_verification_attempts
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
