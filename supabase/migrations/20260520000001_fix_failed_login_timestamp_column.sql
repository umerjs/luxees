-- Remote DB still uses attempted_at from security_hardening; align column + RPC timestamps.

ALTER TABLE public.failed_login_attempts
  ADD COLUMN IF NOT EXISTS created_at timestamptz;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'failed_login_attempts'
      AND column_name = 'attempted_at'
  ) THEN
    UPDATE public.failed_login_attempts
    SET created_at = attempted_at
    WHERE created_at IS NULL
      AND attempted_at IS NOT NULL;
  END IF;
END;
$$;

ALTER TABLE public.failed_login_attempts
  ALTER COLUMN created_at SET DEFAULT now();

UPDATE public.failed_login_attempts
SET created_at = now()
WHERE created_at IS NULL;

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
    AND COALESCE(created_at, attempted_at, now()) > now() - interval '15 minutes';

  RETURN COALESCE(v_failed_count, 0) >= 5;
END;
$$;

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
DECLARE
  v_identifier text := lower(trim(p_identifier));
  v_type text := COALESCE(NULLIF(trim(p_identifier_type), ''), 'email');
BEGIN
  IF v_identifier IS NULL OR length(v_identifier) = 0 THEN
    RETURN;
  END IF;

  INSERT INTO public.failed_login_attempts (
    identifier,
    identifier_type,
    was_successful,
    created_at,
    attempted_at
  )
  VALUES (
    v_identifier,
    v_type,
    COALESCE(p_was_successful, false),
    now(),
    now()
  );

  IF p_was_successful THEN
    DELETE FROM public.failed_login_attempts
    WHERE identifier = v_identifier
      AND identifier_type = v_type
      AND was_successful = false;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_account_lockout(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_auth_login_attempt(text, text, boolean) TO anon, authenticated;
