-- Server-authoritative auth gate on profiles (Phase 1)

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'auth_gate_status') THEN
    CREATE TYPE public.auth_gate_status AS ENUM (
      'none',
      'email_verify',
      'two_factor',
      'complete',
      'admin_verify'
    );
  END IF;
END
$$;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS auth_gate public.auth_gate_status NOT NULL DEFAULT 'none';

CREATE INDEX IF NOT EXISTS idx_profiles_auth_gate
  ON public.profiles (id, auth_gate);

-- Prevent authenticated clients from forging auth_gate (service role / edge functions only)
CREATE OR REPLACE FUNCTION public.protect_profiles_auth_gate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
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

COMMENT ON COLUMN public.profiles.auth_gate IS 'Server-managed access gate; written by edge functions only.';
