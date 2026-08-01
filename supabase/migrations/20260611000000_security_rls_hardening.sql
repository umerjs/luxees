-- =============================================================================
-- Security RLS Hardening
-- Fixes 6 findings from the audit (S03, S04, S12, S14, S15)
-- =============================================================================

-- =============================================================================
-- S03: Fix "Admins full access" policies on store_settings, shipping_zones,
-- payment_methods that used USING(true) for TO authenticated.
-- Replace with proper has_role(auth.uid(), 'admin') check.
-- =============================================================================

-- store_settings
DO $$
BEGIN
  IF to_regclass('public.store_settings') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Admins full access" ON public.store_settings;
    CREATE POLICY "Admins full access" ON public.store_settings
      FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'admin'::public.app_role))
      WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

-- shipping_zones (may not exist in every environment)
DO $$
BEGIN
  IF to_regclass('public.shipping_zones') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Admins full access" ON public.shipping_zones;
    CREATE POLICY "Admins full access" ON public.shipping_zones
      FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'admin'::public.app_role))
      WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

-- payment_methods (may not exist in every environment)
DO $$
BEGIN
  IF to_regclass('public.payment_methods') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Admins full access" ON public.payment_methods;
    CREATE POLICY "Admins full access" ON public.payment_methods
      FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'admin'::public.app_role))
      WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

-- =============================================================================
-- S04: Fix is_employee() function to check user_roles.active = true
-- This was missed when has_role() was updated in 20260521000004
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_employee(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'employee', 'delivery', 'warehouse', 'support', 'product_manager', 'content_creator')
      AND active = true
  )
$$;

-- =============================================================================
-- S12: Fix sale_settings / sale_banners admin RLS policies that referenced
-- nonexistent profiles.role column. Replace with has_role().
-- =============================================================================

-- sale_settings admin policy
DROP POLICY IF EXISTS "Admin full access for sale_settings" ON public.sale_settings;
CREATE POLICY "Admin full access for sale_settings" ON public.sale_settings
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- sale_banners admin policy
DROP POLICY IF EXISTS "Admin full access for sale_banners" ON public.sale_banners;
CREATE POLICY "Admin full access for sale_banners" ON public.sale_banners
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- =============================================================================
-- S14: Add admin SELECT policy for security_settings table
-- Currently only service_role has access; admins need read access via client
-- =============================================================================

CREATE POLICY "Admins can read security settings" ON public.security_settings
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- =============================================================================
-- S15: Restrict abandoned_cart_emails INSERT to service_role only
-- The previous policy allowed any caller to insert via WITH CHECK (true)
-- =============================================================================

DROP POLICY IF EXISTS "System can create abandoned cart emails" ON public.abandoned_cart_emails;
CREATE POLICY "System can create abandoned cart emails" ON public.abandoned_cart_emails
  FOR INSERT TO service_role
  WITH CHECK (true);
