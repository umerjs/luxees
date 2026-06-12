-- Phone OTP verification for signup and checkout

-- Add phone_verified columns to profiles
ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;

-- OTP codes table (mirrors email_verification_codes pattern)
CREATE TABLE IF NOT EXISTS phone_otp_codes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       text NOT NULL,
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  code_hash   text NOT NULL,
  expires_at  timestamptz NOT NULL DEFAULT (now() + interval '10 minutes'),
  verified    boolean NOT NULL DEFAULT false,
  context     text NOT NULL DEFAULT 'signup',
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE phone_otp_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service role only" ON phone_otp_codes USING (false);

-- Index for lookups
CREATE INDEX IF NOT EXISTS phone_otp_codes_phone_idx ON phone_otp_codes(phone, verified, expires_at);

-- Auto-cleanup expired codes
CREATE OR REPLACE FUNCTION cleanup_expired_phone_otps()
RETURNS void LANGUAGE sql SECURITY DEFINER AS $$
  DELETE FROM phone_otp_codes WHERE expires_at < now() - interval '1 hour';
$$;
