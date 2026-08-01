-- =============================================================================
-- Audit Phase 1 (addendum): Revoke client access to reservation RPCs
--
-- reserve_product_stock_safe / reserve_variant_stock_safe are SECURITY DEFINER
-- and only ever called from edge functions (stripe-webhook, checkout) using the
-- service role key. Postgres grants EXECUTE to PUBLIC by default (covering anon
-- and authenticated), so any visitor could call them from the browser console
-- and reserve arbitrary stock quantities, locking up inventory and blocking
-- legitimate purchases. Remove every non-service grant and keep only service_role.
-- =============================================================================

REVOKE ALL ON FUNCTION public.reserve_product_stock_safe(UUID, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reserve_product_stock_safe(UUID, INT) FROM anon;
REVOKE ALL ON FUNCTION public.reserve_product_stock_safe(UUID, INT) FROM authenticated;

REVOKE ALL ON FUNCTION public.reserve_variant_stock_safe(UUID, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reserve_variant_stock_safe(UUID, INT) FROM anon;
REVOKE ALL ON FUNCTION public.reserve_variant_stock_safe(UUID, INT) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.reserve_product_stock_safe(UUID, INT) TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_variant_stock_safe(UUID, INT) TO service_role;
