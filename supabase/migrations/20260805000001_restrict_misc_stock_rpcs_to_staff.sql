-- =============================================================================
-- Audit Phase 1 (addendum): Restrict remaining SECURITY DEFINER RPCs to staff
--
-- The widened security search found the same missing-role-check hole in three
-- more SECURITY DEFINER functions that were granted to authenticated:
--
--   1. complete_return_and_restock(UUID, UUID)  (20260126150000)
--      Any logged-in customer could complete a return and restock inventory on
--      any return request, and pass an arbitrary p_admin_id to forge the audit
--      trail in inventory_adjustments.
--   2. update_product_stock(UUID, INTEGER)      (20260310000000)
--      Any logged-in customer could add/remove arbitrary stock on any product.
--      The only caller is the admin-inventory edge function, which runs with
--      the service_role key, so revoke the client grants entirely and keep only
--      service_role (mirrors revoke_client_reserve_stock).
--   3. get_dashboard_stats()                    (20260527000000 / ...28000000)
--      Exposes revenue / order / customer-count metrics to any logged-in user.
--      No client calls it today; gate it on staff so it stays safe if used.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. complete_return_and_restock: staff gate + audit id from the real caller
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.complete_return_and_restock(p_return_id UUID, p_admin_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_item RECORD;
    v_variant_id UUID;
    v_current_status TEXT;
BEGIN
    IF NOT public.is_employee(auth.uid()) THEN
        RAISE EXCEPTION 'Forbidden: staff access required';
    END IF;

    -- 1. Get current status and verify
    SELECT status INTO v_current_status FROM public.return_requests WHERE id = p_return_id;

    IF v_current_status IS NULL THEN
        RAISE EXCEPTION 'Return request not found';
    END IF;

    IF v_current_status != 'approved' THEN
        RAISE EXCEPTION 'Return request must be in approved status to be completed (current status: %)', v_current_status;
    END IF;

    -- 2. Update status to completed
    UPDATE public.return_requests
    SET status = 'completed', updated_at = NOW()
    WHERE id = p_return_id;

    -- 3. Loop through return items and restock
    FOR v_item IN
        SELECT ri.quantity, oi.product_id, oi.size, oi.color
        FROM public.return_items ri
        JOIN public.order_items oi ON ri.order_item_id = oi.id
        WHERE ri.return_request_id = p_return_id
    LOOP
        v_variant_id := NULL;

        -- Try to find matching variant by product_id, size, and color
        IF v_item.size IS NOT NULL OR v_item.color IS NOT NULL THEN
            SELECT id INTO v_variant_id
            FROM public.product_variants
            WHERE product_id = v_item.product_id
              AND (size = v_item.size OR (size IS NULL AND v_item.size IS NULL))
              AND (color = v_item.color OR (color IS NULL AND v_item.color IS NULL))
            LIMIT 1;
        END IF;

        IF v_variant_id IS NOT NULL THEN
            -- Update variant stock
            UPDATE public.product_variants
            SET stock = stock + v_item.quantity
            WHERE id = v_variant_id;

            -- Record adjustment
            INSERT INTO public.inventory_adjustments (product_id, variant_id, quantity_change, reason, admin_user_id, notes)
            VALUES (v_item.product_id, v_variant_id, v_item.quantity, 'return', auth.uid(), 'Restocked from return ' || p_return_id);
        ELSE
            -- Update main product stock
            UPDATE public.products
            SET stock = COALESCE(stock, 0) + v_item.quantity
            WHERE id = v_item.product_id;

            -- Record adjustment
            INSERT INTO public.inventory_adjustments (product_id, quantity_change, reason, admin_user_id, notes)
            VALUES (v_item.product_id, v_item.quantity, 'return', auth.uid(), 'Restocked from return ' || p_return_id);
        END IF;
    END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. update_product_stock: client grants revoked, service_role only
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.update_product_stock(UUID, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_product_stock(UUID, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.update_product_stock(UUID, INTEGER) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.update_product_stock(UUID, INTEGER) TO service_role;

-- -----------------------------------------------------------------------------
-- 3. get_dashboard_stats: staff gate
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_employee(auth.uid()) THEN
        RAISE EXCEPTION 'Forbidden: staff access required';
    END IF;

    RETURN json_build_object(
        'total_orders',    (SELECT COUNT(*) FROM public.orders),
        'pending_orders',  (SELECT COUNT(*) FROM public.orders WHERE status = 'pending'),
        'total_revenue',   (SELECT COALESCE(SUM(total_amount), 0) FROM public.orders
                            WHERE status NOT IN ('cancelled', 'refunded')),
        'total_products',  (SELECT COUNT(*) FROM public.products),
        'total_customers', (SELECT COUNT(*) FROM auth.users),
        'low_stock',       (SELECT COUNT(*) FROM public.products WHERE stock <= 10)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_dashboard_stats() FROM anon;

-- Staff calls keep working via the authenticated grant; non-staff are rejected
-- inside the function body.
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats() TO authenticated;
