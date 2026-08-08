-- =============================================================================
-- Audit Phase 2 (2026-08-05)
--
-- Part A — Revoke / drop SECURITY DEFINER RPCs that are dead but still callable.
--
--   Postgres grants EXECUTE on a new function to PUBLIC (anon + authenticated in
--   Supabase) unless a migration explicitly revokes it. The functions below have
--   zero callers anywhere in src/ or supabase/functions/ but were still callable
--   via supabase.rpc() from devtools. All are SECURITY DEFINER, so they bypass
--   RLS:
--
--     * clear_login_attempts / cleanup_*  — wipe login/audit evidence, defeating
--       brute-force lockout protection and deleting the audit trail.
--     * log_sensitive_access / get_user_id — unused utility surface.
--     * cleanup_expired_phone_otps        — same bug class, found by the widened
--       live pg_proc search.
--     * cleanup_expired_password_reset_codes — no longer exists in the live DB
--       (dropped during a later consolidation). Dropped here so fresh projects
--       don't recreate a PUBLIC-callable copy.
--     * get_dashboard_stats               — fully redundant: the
--       get-dashboard-stats edge function computes every number itself with a
--       service-role client and never calls this RPC. Dropped.
--
--   Client grants are revoked; service_role (and the owning postgres role, which
--   also runs the pg_cron schedule for cleanup_old_audit_logs) keep EXECUTE so
--   maintenance tooling and scheduled jobs keep working.
--
-- Part B — has_purchased_product IDOR (audit Section 2).
--   The RPC was SECURITY DEFINER and never verified the caller owns the user id,
--   so any client could probe whether an arbitrary user purchased a product.
--
-- Part C — Discount code usage accounting (audit Section 3).
--   apply_discount_code incremented usage_count as a side effect of *validating*
--   a code. The cart preview (PromoCodeInput), stripe-checkout session creation
--   and the checkout edge function all call it, so abandoned carts and idle
--   lookups counted as redemptions and every real purchase counted twice. The
--   function is now read-only; redemption happens exactly once, atomically, in a
--   trigger on orders INSERT keyed off orders.discount_code_id.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Part A: Revoke / drop dead RPCs
-- -----------------------------------------------------------------------------

-- clear_login_attempts: wipe any user's failed-login history, defeating lockout
REVOKE ALL ON FUNCTION public.clear_login_attempts(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.clear_login_attempts(text) FROM anon;
REVOKE ALL ON FUNCTION public.clear_login_attempts(text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.clear_login_attempts(text) TO service_role;

-- cleanup_old_audit_logs: runs via pg_cron as postgres — unaffected by this
REVOKE ALL ON FUNCTION public.cleanup_old_audit_logs() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_old_audit_logs() FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_old_audit_logs() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_audit_logs() TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_expired_2fa_codes() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_expired_2fa_codes() FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_expired_2fa_codes() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_2fa_codes() TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_expired_verification_codes() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_expired_verification_codes() FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_expired_verification_codes() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_verification_codes() TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_old_login_attempts() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_old_login_attempts() FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_old_login_attempts() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_login_attempts() TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_old_otp_rate_limits() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_old_otp_rate_limits() FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_old_otp_rate_limits() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_otp_rate_limits() TO service_role;

REVOKE ALL ON FUNCTION public.cleanup_expired_phone_otps() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_expired_phone_otps() FROM anon;
REVOKE ALL ON FUNCTION public.cleanup_expired_phone_otps() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_phone_otps() TO service_role;

REVOKE ALL ON FUNCTION public.log_sensitive_access(uuid, text, text, uuid, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.log_sensitive_access(uuid, text, text, uuid, jsonb) FROM anon;
REVOKE ALL ON FUNCTION public.log_sensitive_access(uuid, text, text, uuid, jsonb) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.log_sensitive_access(uuid, text, text, uuid, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.get_user_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_id() FROM anon;
REVOKE ALL ON FUNCTION public.get_user_id() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_id() TO service_role;

-- cleanup_expired_password_reset_codes: dropped from the live DB previously;
-- drop here too so fresh projects don't recreate a PUBLIC-callable copy.
DROP FUNCTION IF EXISTS public.cleanup_expired_password_reset_codes();

-- get_dashboard_stats: dead duplicate of the get-dashboard-stats edge function.
DROP FUNCTION IF EXISTS public.get_dashboard_stats();

-- -----------------------------------------------------------------------------
-- Part B: has_purchased_product — require the caller to be the user (or staff)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_purchased_product(p_user_id uuid, p_product_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path TO 'public'
AS $$
BEGIN
  -- NULL-safe ownership check: anon callers (auth.uid() = NULL) are always
  -- rejected, and staff may check any user.
  IF auth.uid() IS NULL
     OR (p_user_id IS DISTINCT FROM auth.uid() AND NOT public.is_employee(auth.uid()))
  THEN
    RAISE EXCEPTION 'Forbidden: can only check your own purchase history';
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.user_id = p_user_id
      AND oi.product_id = p_product_id::text
      AND o.status IN ('delivered', 'completed')
  );
END;
$$;

-- Only authenticated users (the ReviewForm flow) and service_role need it.
REVOKE ALL ON FUNCTION public.has_purchased_product(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_purchased_product(uuid, uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_purchased_product(uuid, uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- Part C: Discount code usage accounting
-- -----------------------------------------------------------------------------

-- 1. apply_discount_code is now read-only: it validates a code and computes the
--    discount, but no longer increments usage_count. Previews (PromoCodeInput),
--    stripe-checkout session creation and checkout all call it safely.
CREATE OR REPLACE FUNCTION public.apply_discount_code(p_code text, p_order_amount numeric)
RETURNS TABLE(discount_id uuid, discount_type text, discount_value numeric, discount_amount numeric, error_message text)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path TO 'public'
AS $$
DECLARE
  v_discount RECORD;
  v_calculated_discount NUMERIC;
BEGIN
  SELECT
    id,
    code,
    discount_codes.discount_type as dtype,
    discount_codes.discount_value as dvalue,
    usage_count,
    usage_limit,
    valid_from,
    valid_until,
    minimum_purchase,
    active
  INTO v_discount
  FROM public.discount_codes
  WHERE code = p_code;

  IF NOT FOUND THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, 'Invalid discount code'::TEXT;
    RETURN;
  END IF;

  IF NOT v_discount.active THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, 'Discount code is not active'::TEXT;
    RETURN;
  END IF;

  IF v_discount.valid_from > NOW() THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, 'Discount code is not yet valid'::TEXT;
    RETURN;
  END IF;

  IF v_discount.valid_until IS NOT NULL AND v_discount.valid_until < NOW() THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, 'Discount code has expired'::TEXT;
    RETURN;
  END IF;

  IF v_discount.usage_limit IS NOT NULL AND COALESCE(v_discount.usage_count, 0) >= v_discount.usage_limit THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, 'Discount code usage limit reached'::TEXT;
    RETURN;
  END IF;

  IF p_order_amount < v_discount.minimum_purchase THEN
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC,
      'Order amount does not meet minimum purchase requirement'::TEXT;
    RETURN;
  END IF;

  -- Calculate discount amount
  IF v_discount.dtype = 'percentage' THEN
    v_calculated_discount := (p_order_amount * v_discount.dvalue / 100);
  ELSIF v_discount.dtype = 'fixed' THEN
    v_calculated_discount := LEAST(v_discount.dvalue, p_order_amount);
  ELSE
    RETURN QUERY SELECT NULL::UUID, NULL::TEXT, NULL::NUMERIC, NULL::NUMERIC, 'Invalid discount type'::TEXT;
    RETURN;
  END IF;

  -- Return success with discount details (no usage_count mutation)
  RETURN QUERY SELECT
    v_discount.id,
    v_discount.dtype,
    v_discount.dvalue,
    v_calculated_discount,
    NULL::TEXT;
END;
$$;

-- 2. Redemption is counted exactly once, atomically with the order insert, by
--    this trigger. Every path that records a real purchase (checkout COD,
--    stripe-webhook, verify-stripe-payment) inserts an order row with
--    discount_code_id set, so a preview or abandoned cart never counts and a
--    real purchase counts exactly once. The usage_limit guard keeps the counter
--    from ever exceeding the admin-configured cap.
CREATE OR REPLACE FUNCTION public.increment_discount_usage_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.discount_code_id IS NOT NULL THEN
    UPDATE public.discount_codes
    SET usage_count = COALESCE(usage_count, 0) + 1
    WHERE id = NEW.discount_code_id
      AND (usage_limit IS NULL OR COALESCE(usage_count, 0) < usage_limit);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_discount_usage ON public.orders;
CREATE TRIGGER trg_increment_discount_usage
AFTER INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.increment_discount_usage_on_order();

-- Trigger functions are only invoked by the trigger, never by clients directly.
REVOKE ALL ON FUNCTION public.increment_discount_usage_on_order() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.increment_discount_usage_on_order() FROM anon;
REVOKE ALL ON FUNCTION public.increment_discount_usage_on_order() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.increment_discount_usage_on_order() TO service_role;
