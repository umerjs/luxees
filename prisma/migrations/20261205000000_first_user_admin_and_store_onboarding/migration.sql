-- =============================================================================
-- First user becomes the store owner (admin) + store onboarding flag
--
-- Public-schema half, applied by Prisma (prisma_migrate owns these tables).
-- The trigger on auth.users needs the postgres role and lives in
-- supabase/migrations/20261205000001_auth_user_created_trigger.sql.
--
-- 1. handle_new_auth_user(): creates the profile row (idempotent). The very
--    first account on a fresh store gets the `admin` role. This happens only
--    once: store_settings.owner_bootstrapped becomes 'true' and later sign-ups
--    are customers, even if every admin is removed afterwards.
-- 2. store_has_admin(): lets /admin/auth choose between "create owner account"
--    and "sign in" without exposing user data.
-- 3. store_onboarding_completed: 'false' on a fresh store so the owner is sent
--    to /admin/onboarding; stores that already have an admin are marked done.
-- =============================================================================

INSERT INTO public.store_settings (id, key, value, created_at, updated_at)
SELECT gen_random_uuid(), 'owner_bootstrapped',
       CASE WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin')
            THEN 'true' ELSE 'false' END,
       now(), now()
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.store_settings (id, key, value, created_at, updated_at)
SELECT gen_random_uuid(), 'store_onboarding_completed',
       CASE WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin')
            THEN 'true' ELSE 'false' END,
       now(), now()
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_is_owner boolean := false;
BEGIN
  -- Serialise concurrent sign-ups so only one account can become the owner.
  PERFORM pg_advisory_xact_lock(hashtext('luxee:owner_bootstrap'));

  SELECT COALESCE(
           (SELECT value <> 'true' FROM public.store_settings
             WHERE key = 'owner_bootstrapped'),
           true)
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin')
    INTO v_is_owner;

  INSERT INTO public.profiles (
    id, email, full_name, phone, skip_onboarding, last_email_verified_at,
    created_at, updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    -- The owner sets up the store, not a delivery address.
    v_is_owner,
    -- The owner creates the store from /admin/auth; there is no existing
    -- account to protect, so the first email check is skipped.
    CASE WHEN v_is_owner THEN now() ELSE NULL END,
    now(),
    now()
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_is_owner THEN
    INSERT INTO public.user_roles (id, user_id, role, active, created_at)
    VALUES (gen_random_uuid(), NEW.id, 'admin', true, now())
    ON CONFLICT (user_id, role) DO UPDATE SET active = true;

    INSERT INTO public.store_settings (id, key, value, created_at, updated_at)
    VALUES (gen_random_uuid(), 'owner_bootstrapped', 'true', now(), now())
    ON CONFLICT (key) DO UPDATE SET value = 'true', updated_at = now();

    INSERT INTO public.store_settings (id, key, value, created_at, updated_at)
    VALUES (gen_random_uuid(), 'store_onboarding_completed', 'false', now(), now())
    ON CONFLICT (key) DO UPDATE SET value = 'false', updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM anon, authenticated;
  END IF;
  -- postgres attaches the trigger; supabase_auth_admin fires it.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
    GRANT EXECUTE ON FUNCTION public.handle_new_auth_user() TO postgres;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'supabase_auth_admin') THEN
    GRANT EXECUTE ON FUNCTION public.handle_new_auth_user() TO supabase_auth_admin;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.store_has_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin')
      OR COALESCE(
           (SELECT value = 'true' FROM public.store_settings
             WHERE key = 'owner_bootstrapped'),
           false);
$$;

REVOKE ALL ON FUNCTION public.store_has_admin() FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    GRANT EXECUTE ON FUNCTION public.store_has_admin() TO anon, authenticated;
  END IF;
END $$;
