-- =============================================================================
-- Audit Phase 6: Write an inventory_adjustments 'sale' row on shipment
--
-- cancel_order_stock records a 'cancellation' adjustment on every cancellation,
-- but ship_order_stock deducted stock with no audit trail -- the adjustment
-- history only ever showed cancellations, never the "sales" that actually
-- reduced inventory.
--
-- Fix: mirror cancel_order_stock and INSERT a row per order item on shipment,
-- with reason 'sale' and a NEGATIVE quantity_change (stock goes down), which
-- matches the signed convention used by admin-inventory (change < 0 = stock
-- removed). The idempotency guard above means this only fires on the real
-- shipped transition, so a double-ship cannot double-log.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.ship_order_stock(p_order_id UUID)
RETURNS TABLE(success BOOLEAN, error_message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_item RECORD;
    v_variant_id UUID;
BEGIN
    IF NOT public.is_employee(auth.uid()) THEN
        RAISE EXCEPTION 'Forbidden: staff access required';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.orders WHERE id = p_order_id) THEN
        RETURN QUERY SELECT false, 'Order not found'::TEXT;
        RETURN;
    END IF;

    -- Idempotency guard: already shipped / delivered / cancelled orders skip
    IF EXISTS (
        SELECT 1 FROM public.orders
        WHERE id = p_order_id
          AND status IN ('shipped', 'delivered', 'cancelled')
    ) THEN
        RETURN QUERY SELECT true, NULL::TEXT;
        RETURN;
    END IF;

    FOR v_item IN
        SELECT oi.product_id, oi.quantity, oi.size, oi.color
        FROM public.order_items oi
        WHERE oi.order_id = p_order_id
    LOOP
        -- Try to find matching variant by product_id + size + color
        SELECT id INTO v_variant_id
        FROM public.product_variants
        WHERE product_id = v_item.product_id
          AND (size IS NOT DISTINCT FROM v_item.size)
          AND (color IS NOT DISTINCT FROM v_item.color)
        LIMIT 1;

        IF v_variant_id IS NOT NULL THEN
            -- Deduct physical stock and release reservation atomically
            UPDATE public.product_variants
            SET stock = stock - v_item.quantity,
                reserved = GREATEST(reserved - v_item.quantity, 0)
            WHERE id = v_variant_id AND stock >= v_item.quantity;

            IF NOT FOUND THEN
                RETURN QUERY SELECT false, 'Insufficient stock for shipped item'::TEXT;
                RETURN;
            END IF;

            INSERT INTO public.inventory_adjustments (product_id, variant_id, quantity_change, reason, notes)
            VALUES (v_item.product_id, v_variant_id, -v_item.quantity, 'sale', 'Order ' || p_order_id);
        ELSE
            -- No variant match: operate on product directly
            UPDATE public.products
            SET stock = stock - v_item.quantity,
                reserved = GREATEST(reserved - v_item.quantity, 0)
            WHERE id = v_item.product_id AND stock >= v_item.quantity;

            IF NOT FOUND THEN
                RETURN QUERY SELECT false, 'Insufficient stock for shipped item'::TEXT;
                RETURN;
            END IF;

            INSERT INTO public.inventory_adjustments (product_id, quantity_change, reason, notes)
            VALUES (v_item.product_id, -v_item.quantity, 'sale', 'Order ' || p_order_id);
        END IF;
    END LOOP;

    RETURN QUERY SELECT true, NULL::TEXT;
END;
$$;
