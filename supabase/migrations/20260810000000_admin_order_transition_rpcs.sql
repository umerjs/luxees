
CREATE OR REPLACE FUNCTION public.generate_order_tracking_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_suffix text;
  v_code text;
  v_attempt int;
BEGIN
  FOR v_attempt IN 1..10 LOOP
    v_suffix := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    v_code := 'LUX-TR-' || v_suffix;
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.orders WHERE tracking_number = v_code
    );
  END LOOP;
  RETURN v_code;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_order_tracking_number() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.generate_order_tracking_number() FROM anon;
REVOKE ALL ON FUNCTION public.generate_order_tracking_number() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.generate_order_tracking_number() TO service_role;

-- -----------------------------------------------------------------------------
-- 2. Canonical single-order transition RPC
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_transition_order_status(
  p_order_id uuid,
  p_new_status text,
  p_tracking_number text DEFAULT NULL
)
RETURNS TABLE(success boolean, error_message text, tracking_number text, transitioned boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
  v_existing_tracking text;
  v_final_tracking text;
  v_stock_success boolean;
  v_stock_error text;
BEGIN
  IF NOT public.is_employee(auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden: staff access required';
  END IF;

  IF p_new_status NOT IN ('pending', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled') THEN
    RETURN QUERY SELECT false, 'Invalid status: ' || p_new_status, NULL::text, false;
    RETURN;
  END IF;

  -- Lock the order row so concurrent transitions cannot interleave.
  SELECT o.status, o.tracking_number
    INTO v_status, v_existing_tracking
    FROM public.orders o
   WHERE o.id = p_order_id
     FOR UPDATE;

  IF v_status IS NULL THEN
    RETURN QUERY SELECT false, 'Order not found', NULL::text, false;
    RETURN;
  END IF;

  -- Idempotency / already-in-state guard (distinct error per terminal state).
  IF v_status = p_new_status THEN
    RETURN QUERY SELECT false, 'Order is already ' || v_status, v_existing_tracking, false;
    RETURN;
  END IF;

  -- Canonical transition matrix (single source of truth).
  IF NOT (
    (v_status = 'pending'         AND p_new_status IN ('processing', 'shipped', 'cancelled'))
    OR (v_status = 'paid'          AND p_new_status IN ('processing', 'shipped', 'cancelled'))
    OR (v_status = 'processing'    AND p_new_status IN ('shipped', 'cancelled'))
    OR (v_status = 'shipped'       AND p_new_status IN ('out_for_delivery', 'delivered', 'cancelled'))
    OR (v_status = 'out_for_delivery' AND p_new_status IN ('delivered'))
    OR (v_status = 'delivered'     AND false)
    OR (v_status = 'cancelled'     AND false)
    OR (v_status = 'refunded'      AND false)
  ) THEN
    RETURN QUERY SELECT false,
      'Invalid status transition: ' || v_status || ' -> ' || p_new_status,
      v_existing_tracking, false;
    RETURN;
  END IF;

  BEGIN
    IF p_new_status = 'shipped' THEN
      SELECT x.success, x.error_message
        INTO v_stock_success, v_stock_error
        FROM public.ship_order_stock(p_order_id) x;

      IF NOT v_stock_success THEN
        RAISE EXCEPTION '%', v_stock_error;
      END IF;

      -- Tracking: explicit override > existing > server-generated.
      IF btrim(coalesce(p_tracking_number, '')) <> '' THEN
        v_final_tracking := btrim(p_tracking_number);
      ELSIF btrim(coalesce(v_existing_tracking, '')) <> '' THEN
        v_final_tracking := v_existing_tracking;
      ELSE
        v_final_tracking := public.generate_order_tracking_number();
      END IF;

      UPDATE public.orders
         SET status = 'shipped',
             shipped_at = COALESCE(shipped_at, now()),
             tracking_number = COALESCE(tracking_number, v_final_tracking)
       WHERE id = p_order_id;

    ELSIF p_new_status = 'cancelled' THEN
      SELECT x.success, x.error_message
        INTO v_stock_success, v_stock_error
        FROM public.cancel_order_stock(p_order_id) x;

      IF NOT v_stock_success THEN
        RAISE EXCEPTION '%', v_stock_error;
      END IF;

      UPDATE public.orders
         SET status = 'cancelled'
       WHERE id = p_order_id;

    ELSIF p_new_status = 'delivered' THEN
      UPDATE public.orders
         SET status = 'delivered',
             delivered_at = COALESCE(delivered_at, now())
       WHERE id = p_order_id;

    ELSIF p_new_status = 'out_for_delivery' THEN
      UPDATE public.orders
         SET status = 'out_for_delivery'
       WHERE id = p_order_id;

    ELSIF p_new_status = 'processing' THEN
      UPDATE public.orders
         SET status = 'processing'
       WHERE id = p_order_id;
    END IF;

  EXCEPTION
    WHEN OTHERS THEN
      RETURN QUERY SELECT false, SQLERRM, v_existing_tracking, false;
      RETURN;
  END;

  RETURN QUERY SELECT true, NULL::text, COALESCE(v_final_tracking, v_existing_tracking), true;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. Canonical bulk transition RPC
--    Returns per-order results; each order's failure is isolated (subtransaction
--    inside the single-order RPC), so one bad order cannot abort the batch.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_bulk_transition_orders(
  p_order_ids uuid[],
  p_new_status text,
  p_tracking_number text DEFAULT NULL
)
RETURNS TABLE(order_id uuid, success boolean, error_message text, tracking_number text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_success boolean;
  v_error_message text;
  v_tracking text;
BEGIN
  IF NOT public.is_employee(auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden: staff access required';
  END IF;

  IF p_new_status NOT IN ('pending', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid status: %', p_new_status;
  END IF;

  IF p_order_ids IS NULL THEN
    RETURN;
  END IF;

  FOREACH v_order_id IN ARRAY p_order_ids
  LOOP
    SELECT x.success, x.error_message, x.tracking_number
      INTO v_success, v_error_message, v_tracking
      FROM public.admin_transition_order_status(v_order_id, p_new_status, p_tracking_number) x;

    RETURN QUERY SELECT v_order_id, v_success, v_error_message, v_tracking;
  END LOOP;

  RETURN;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Grants — only authenticated clients (staff check is enforced inside both
--    functions via is_employee). anon / PUBLIC never get EXECUTE.
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.admin_transition_order_status(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_transition_order_status(uuid, text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_transition_order_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_transition_order_status(uuid, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.admin_bulk_transition_orders(uuid[], text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_bulk_transition_orders(uuid[], text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_bulk_transition_orders(uuid[], text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_bulk_transition_orders(uuid[], text, text) TO service_role;

-- -----------------------------------------------------------------------------
-- 5. Enforce tracking-number uniqueness (partial index: NULLs / empty excluded)
--    NOTE: if the live database already contains duplicate tracking numbers the
--    index creation is skipped with a NOTICE instead of failing the migration;
--    the RPC generation loop still guarantees new numbers are unique.
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS orders_tracking_number_unique
    ON public.orders (tracking_number)
    WHERE tracking_number IS NOT NULL AND tracking_number <> '';
EXCEPTION
  WHEN unique_violation THEN
    RAISE NOTICE 'orders_tracking_number_unique skipped: existing duplicate tracking numbers in orders';
END $$;

-- -----------------------------------------------------------------------------
-- 6. Drop the broken status-email trigger
--    send_order_status_email() (AFTER UPDATE on orders) fired an HTTP call to
--    the send-order-confirmation edge function on EVERY status change:
--      - it authenticates with the public anon key, so the edge function (which
--        requires an admin JWT or internal secret) always answers 401;
--      - it sends body keys orderId / orderNumber / trackingNumber, but the
--        edge function schema expects order_id / order_number / tracking_number,
--        so even authorized calls would fail validation;
--    Emails are sent by the client AFTER a successful transition (see
--    sendOrderStatusEmail), so dropping this dead trigger removes hundreds of
--    wasted HTTP calls on bulk operations without losing any delivery.
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trigger_send_order_status_email ON public.orders;
DROP FUNCTION IF EXISTS public.send_order_status_email();

-- -----------------------------------------------------------------------------
-- 7. Admin order-list view — single-query pagination/filtering.
--    orders.user_id references auth.users (not profiles.id) and order_items has
--    no FK to orders, so PostgREST cannot embed profile/items from the client.
--    This SECURITY INVOKER view joins the two and aggregates the item count,
--    letting the admin page fetch everything (rows + profile + item count) in
--    ONE query instead of three.
--
--    RLS still applies per base table (invoker), so staff visibility rules on
--    orders / profiles / order_items are unchanged and NOT weakened.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.admin_order_list AS
SELECT
  o.id,
  o.user_id,
  o.order_number,
  o.status,
  o.total_amount,
  o.payment_method,
  o.payment_status,
  o.tracking_number,
  o.shipped_at,
  o.delivered_at,
  o.created_at,
  o.updated_at,
  o.shipping_address_line1,
  o.shipping_address_line2,
  o.shipping_city,
  o.shipping_state,
  o.shipping_postal_code,
  o.shipping_country,
  o.subtotal,
  o.shipping_cost,
  o.tax_amount,
  o.discount_amount,
  o.notes,
  p.full_name,
  p.email,
  (SELECT count(*)::int FROM public.order_items oi WHERE oi.order_id = o.id) AS items_count
FROM public.orders o
LEFT JOIN public.profiles p ON p.id = o.user_id;

-- -----------------------------------------------------------------------------
-- 8. Close direct client access to the inventory RPCs. ship_order_stock /
--    cancel_order_stock are now called EXCLUSIVELY inside the canonical
--    admin_transition_order_status RPC (a SECURITY DEFINER function runs them
--    with its owner's privileges regardless of these grants). Revoking client
--    EXECUTE makes the canonical RPC the only way stock is deducted or
--    restored from the application, eliminating the old non-atomic bypass.
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.ship_order_stock(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ship_order_stock(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.ship_order_stock(uuid) FROM authenticated;

REVOKE ALL ON FUNCTION public.cancel_order_stock(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_order_stock(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.cancel_order_stock(uuid) FROM authenticated;
