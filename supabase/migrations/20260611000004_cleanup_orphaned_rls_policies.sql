-- =============================================================================
-- Clean up orphaned / overlapping RLS policies
--
-- 1. product_images: Old policies from initial dump survive because the
--    20260523000000 migration drops by different policy names.
-- 2. cart_items: Old "Users can add to their cart" INSERT policy was never
--    dropped when "Users can manage their own cart items" ALL policy was added.
-- 3. user_2fa_codes: Duplicate "Users can view own 2FA codes" policies.
-- 4. failed_login_attempts: Old open RLS policy (no TO clause) from
--    migration 20260301083158 was fixed in 20260301083209.
-- =============================================================================

-- =============================================================================
-- 1. Drop old product_images policies that overlap with the granular ones
--    created in 20260523000000_admin_products_schema.sql
-- =============================================================================
DROP POLICY IF EXISTS "Anyone can view product images" ON public.product_images;
DROP POLICY IF EXISTS "Admins can manage product images" ON public.product_images;

-- =============================================================================
-- 2. Drop old cart_items INSERT policy that overlaps with newer ALL policy
-- =============================================================================
DROP POLICY IF EXISTS "Users can add to their cart" ON public.cart_items;

-- =============================================================================
-- 3. Drop duplicate user_2fa_codes policies (only keep one per function)
-- =============================================================================
DROP POLICY IF EXISTS "Users can validate their own codes" ON public.user_2fa_codes;

-- =============================================================================
-- 4. Drop the old open failed_login_attempts policy (no TO clause)
-- =============================================================================
DROP POLICY IF EXISTS "Users can view their own failed login attempts" ON public.failed_login_attempts;
