-- Align check_account_lockout with the client RPC contract and allow pre-auth callers.
-- Production may still have the older TABLE-returning overload (p_email, p_max_attempts, p_lockout_minutes).

DROP FUNCTION IF EXISTS public.check_account_lockout(text, integer, integer);
DROP FUNCTION IF EXISTS public.check_account_lockout(text, text);

CREATE OR REPLACE FUNCTION public.check_account_lockout(
  p_identifier text,
  p_type text DEFAULT 'email'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_failed_count integer;
BEGIN
  IF p_identifier IS NULL OR length(trim(p_identifier)) = 0 THEN
    RETURN false;
  END IF;

  SELECT COUNT(*)::integer INTO v_failed_count
  FROM public.failed_login_attempts
  WHERE identifier = lower(trim(p_identifier))
    AND identifier_type = p_type
    AND was_successful = false
    AND created_at > now() - interval '15 minutes';

  RETURN COALESCE(v_failed_count, 0) >= 5;
END;
$$;

COMMENT ON FUNCTION public.check_account_lockout(text, text)
  IS 'Returns true when an identifier has >= 5 failed logins in the last 15 minutes';

-- Record login outcomes without exposing failed_login_attempts to direct client writes (anon-safe).
DROP FUNCTION IF EXISTS public.record_auth_login_attempt(text, text, boolean);

CREATE OR REPLACE FUNCTION public.record_auth_login_attempt(
  p_identifier text,
  p_identifier_type text DEFAULT 'email',
  p_was_successful boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF p_identifier IS NULL OR length(trim(p_identifier)) = 0 THEN
    RETURN;
  END IF;

  INSERT INTO public.failed_login_attempts (
    identifier,
    identifier_type,
    was_successful
  )
  VALUES (
    lower(trim(p_identifier)),
    COALESCE(NULLIF(trim(p_identifier_type), ''), 'email'),
    COALESCE(p_was_successful, false)
  );

  IF p_was_successful THEN
    DELETE FROM public.failed_login_attempts
    WHERE identifier = lower(trim(p_identifier))
      AND identifier_type = COALESCE(NULLIF(trim(p_identifier_type), ''), 'email')
      AND was_successful = false;
  END IF;
END;
$$;

COMMENT ON FUNCTION public.record_auth_login_attempt(text, text, boolean)
  IS 'SECURITY DEFINER: record a login attempt; successful logins clear prior failures for the identifier';

GRANT EXECUTE ON FUNCTION public.check_account_lockout(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_auth_login_attempt(text, text, boolean) TO anon, authenticated;
