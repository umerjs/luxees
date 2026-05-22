-- Fix infinite 2FA loop: bypass trigger via SECURITY DEFINER rpc()
--
-- Root cause: the protect_profiles_auth_gate trigger reverts auth_gate
-- changes even when called via service-role REST API from edge functions.
-- This happens because auth.role() may not return 'service_role' for
-- REST API calls made from inside an edge function.
--
-- Fix:
--   1. Add a SECURITY DEFINER rpc() function that edge functions call
--      instead of using the REST API directly for auth_gate updates.
--      It sets a custom session variable (app.allow_auth_gate_update)
--      BEFORE the UPDATE, so the trigger can check it.
--   2. Update the trigger to check that variable. If set, allow the
--      change regardless of auth.role().

-- ── Helper: set auth_gate + last_2fa_verified_at atomically ──────────
CREATE OR REPLACE FUNCTION public.set_auth_gate(
    p_user_id            uuid,
    p_auth_gate          text DEFAULT NULL,       -- NULL = keep current
    p_last_2fa_verified_at timestamptz DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Signal the trigger to allow the auth_gate change.
  PERFORM set_config('app.allow_auth_gate_update', 'true', true);

  UPDATE public.profiles
  SET
    auth_gate           = COALESCE(p_auth_gate, auth_gate)::auth_gate_status,
    last_2fa_verified_at = COALESCE(p_last_2fa_verified_at, last_2fa_verified_at)
  WHERE id = p_user_id;
END;
$$;

-- Only service_role (edge functions via the service-role key) may call this.
REVOKE EXECUTE ON FUNCTION public.set_auth_gate FROM anon, authenticated, public;
-- service_role execute is granted by default, but be explicit:
GRANT EXECUTE ON FUNCTION public.set_auth_gate TO service_role;

-- ── Update trigger to accept the bypass signal ──────────────────────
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
