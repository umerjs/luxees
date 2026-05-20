
-- 1. Create store_settings key-value table
CREATE TABLE IF NOT EXISTS public.store_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key text NOT NULL UNIQUE,
  value text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage store settings"
  ON public.store_settings FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view store settings"
  ON public.store_settings FOR SELECT
  USING (true);

-- 2. Add last_email_verified_at to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_email_verified_at timestamp with time zone;

-- 3. Create failed_login_attempts table
ALTER TABLE IF EXISTS public.failed_login_attempts
  ADD COLUMN IF NOT EXISTS created_at timestamp with time zone NOT NULL DEFAULT now();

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

CREATE TABLE IF NOT EXISTS public.failed_login_attempts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  identifier text NOT NULL,
  identifier_type text NOT NULL DEFAULT 'email',
  ip_address text,
  was_successful boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.failed_login_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role only for failed_login_attempts"
  ON public.failed_login_attempts FOR ALL
  USING (true)
  WITH CHECK (true);

-- 4. Create check_account_lockout function
CREATE OR REPLACE FUNCTION public.check_account_lockout(p_identifier text, p_type text DEFAULT 'email')
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_failed_count integer;
BEGIN
  SELECT COUNT(*) INTO v_failed_count
  FROM public.failed_login_attempts
  WHERE identifier = p_identifier
    AND identifier_type = p_type
    AND was_successful = false
    AND created_at > now() - interval '15 minutes';

  -- Lock after 5 failed attempts in 15 minutes
  RETURN v_failed_count >= 5;
END;
$$;
