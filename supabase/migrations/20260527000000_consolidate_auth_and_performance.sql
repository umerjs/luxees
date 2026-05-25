-- Phase 3: Consolidate OTP/auth gate infrastructure + get_dashboard_stats RPC
-- All statements are idempotent (IF NOT EXISTS / CREATE OR REPLACE)

-- ─── 1. Ensure auth_gate_status enum type exists ──────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'auth_gate_status') THEN
    CREATE TYPE public.auth_gate_status AS ENUM (
      'none', 'email_verify', 'two_factor', 'complete', 'admin_verify'
    );
  END IF;
END
$$;

-- ─── 2. Ensure profiles has all needed columns ─────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS auth_gate public.auth_gate_status NOT NULL DEFAULT 'none';
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_email_verified_at timestamptz;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_2fa_verified_at timestamptz;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS skip_onboarding boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_profiles_auth_gate
  ON public.profiles (id, auth_gate);

-- ─── 3. protect_profiles_auth_gate trigger ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.protect_profiles_auth_gate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF current_setting('app.allow_auth_gate_update', true) IS DISTINCT FROM 'true'
     AND auth.role() IS DISTINCT FROM 'service_role'
     AND NEW.auth_gate IS DISTINCT FROM OLD.auth_gate THEN
    NEW.auth_gate := OLD.auth_gate;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profiles_auth_gate_trigger ON public.profiles;
CREATE TRIGGER protect_profiles_auth_gate_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profiles_auth_gate();

-- ─── 4. set_auth_gate RPC ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_auth_gate(
    p_user_id            uuid,
    p_auth_gate          text DEFAULT NULL,
    p_last_2fa_verified_at timestamptz DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  PERFORM set_config('app.allow_auth_gate_update', 'true', true);
  UPDATE public.profiles
  SET
    auth_gate            = COALESCE(p_auth_gate, auth_gate)::auth_gate_status,
    last_2fa_verified_at = COALESCE(p_last_2fa_verified_at, last_2fa_verified_at)
  WHERE id = p_user_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_auth_gate FROM anon, authenticated, public;
GRANT EXECUTE ON FUNCTION public.set_auth_gate TO service_role;

-- ─── 5. user_2fa_verification_attempts table ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_2fa_verification_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_2fa_verification_attempts_lookup
  ON public.user_2fa_verification_attempts (user_id, created_at DESC);

ALTER TABLE public.user_2fa_verification_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role manages user 2fa verification attempts"
  ON public.user_2fa_verification_attempts;
CREATE POLICY "Service role manages user 2fa verification attempts"
  ON public.user_2fa_verification_attempts
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- ─── 6. Ensure user_2fa_codes has code_hash column ──────────────────────────
ALTER TABLE public.user_2fa_codes
  ADD COLUMN IF NOT EXISTS code_hash text;

ALTER TABLE public.user_2fa_codes
  ALTER COLUMN code DROP NOT NULL;

-- ─── 7. get_dashboard_stats RPC ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS json
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT json_build_object(
    'total_orders',    (SELECT COUNT(*) FROM public.orders),
    'pending_orders',  (SELECT COUNT(*) FROM public.orders WHERE status = 'pending'),
    'total_revenue',   (SELECT COALESCE(SUM(total_amount), 0) FROM public.orders
                        WHERE status NOT IN ('cancelled', 'refunded')),
    'total_products',  (SELECT COUNT(*) FROM public.products WHERE is_active = true),
    'total_customers', (SELECT COUNT(*) FROM auth.users),
    'low_stock',       (SELECT COUNT(*) FROM public.inventory WHERE quantity < 10)
  )
$$;

GRANT EXECUTE ON FUNCTION public.get_dashboard_stats TO authenticated;
