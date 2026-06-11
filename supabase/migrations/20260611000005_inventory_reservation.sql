-- Phase 7: Inventory Reservation System
-- Adds reserved stock tracking and order lifecycle inventory management
-- Prevents overselling, handles ship/cancel/refund inventory transitions

-- Add reserved column to products
ALTER TABLE public.products ADD COLUMN reserved INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE public.products ADD CONSTRAINT products_reserved_check CHECK (reserved >= 0);

-- Add reserved column to product_variants
ALTER TABLE public.product_variants ADD COLUMN reserved INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE public.product_variants ADD CONSTRAINT product_variants_reserved_check CHECK (reserved >= 0);

-- Extend inventory_adjustments reason constraint to include reservation and cancellation
ALTER TABLE public.inventory_adjustments DROP CONSTRAINT IF EXISTS inventory_adjustments_reason_check;
ALTER TABLE public.inventory_adjustments ADD CONSTRAINT inventory_adjustments_reason_check 
    CHECK (reason = ANY (ARRAY['sale'::text, 'restock'::text, 'return'::text, 'damage'::text, 'adjustment'::text, 'reservation'::text, 'cancellation'::text]));

-- ============================================================================
-- Individual Item Reserve Functions (used by Edge Functions during checkout)
-- ============================================================================

-- Reserve product stock: atomically increments reserved only if stock available
CREATE OR REPLACE FUNCTION public.reserve_product_stock_safe(p_product_id UUID, p_quantity INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.products 
    SET reserved = reserved + p_quantity
    WHERE id = p_product_id 
      AND (stock - reserved) >= p_quantity;
    RETURN FOUND;
END;
$$;

-- Reserve variant stock: atomically increments reserved only if stock available
CREATE OR REPLACE FUNCTION public.reserve_variant_stock_safe(p_variant_id UUID, p_quantity INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.product_variants 
    SET reserved = reserved + p_quantity
    WHERE id = p_variant_id 
      AND (stock - reserved) >= p_quantity;
    RETURN FOUND;
END;
$$;

-- ============================================================================
-- Order-based Inventory RPCs (used by Frontend Admin/Employee pages)
-- ============================================================================

-- Ship order: convert reserved stock to actual deduction (physical fulfillment)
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
    IF NOT EXISTS (SELECT 1 FROM public.orders WHERE id = p_order_id) THEN
        RETURN QUERY SELECT false, 'Order not found'::TEXT;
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
        END IF;
    END LOOP;

    RETURN QUERY SELECT true, NULL::TEXT;
END;
$$;

-- Cancel/refund order: release reserved or restore deducted stock (handles both new and old order models)
CREATE OR REPLACE FUNCTION public.cancel_order_stock(p_order_id UUID)
RETURNS TABLE(success BOOLEAN, error_message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_item RECORD;
    v_variant_id UUID;
    v_reserved INT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.orders WHERE id = p_order_id) THEN
        RETURN QUERY SELECT false, 'Order not found'::TEXT;
        RETURN;
    END IF;

    FOR v_item IN
        SELECT oi.product_id, oi.quantity, oi.size, oi.color
        FROM public.order_items oi
        WHERE oi.order_id = p_order_id
    LOOP
        -- Try to find matching variant
        SELECT id INTO v_variant_id
        FROM public.product_variants
        WHERE product_id = v_item.product_id
          AND (size IS NOT DISTINCT FROM v_item.size)
          AND (color IS NOT DISTINCT FROM v_item.color)
        LIMIT 1;

        IF v_variant_id IS NOT NULL THEN
            -- Check if stock is still reserved (new model) or already deducted (old model / shipped)
            SELECT reserved INTO v_reserved
            FROM public.product_variants
            WHERE id = v_variant_id;

            IF v_reserved >= v_item.quantity THEN
                -- Stock is reserved: just release the reservation
                UPDATE public.product_variants
                SET reserved = reserved - v_item.quantity
                WHERE id = v_variant_id;
            ELSE
                -- Stock was already deducted: restore physical stock
                UPDATE public.product_variants
                SET stock = stock + v_item.quantity,
                    reserved = GREATEST(reserved - v_item.quantity, 0)
                WHERE id = v_variant_id;
            END IF;

            INSERT INTO public.inventory_adjustments (product_id, variant_id, quantity_change, reason, notes)
            VALUES (v_item.product_id, v_variant_id, v_item.quantity, 'cancellation', 'Order ' || p_order_id);
        ELSE
            -- No variant: handle product directly
            SELECT reserved INTO v_reserved
            FROM public.products
            WHERE id = v_item.product_id;

            IF v_reserved >= v_item.quantity THEN
                UPDATE public.products
                SET reserved = reserved - v_item.quantity
                WHERE id = v_item.product_id;
            ELSE
                UPDATE public.products
                SET stock = stock + v_item.quantity,
                    reserved = GREATEST(reserved - v_item.quantity, 0)
                WHERE id = v_item.product_id;
            END IF;

            INSERT INTO public.inventory_adjustments (product_id, quantity_change, reason, notes)
            VALUES (v_item.product_id, v_item.quantity, 'cancellation', 'Order ' || p_order_id);
        END IF;
    END LOOP;

    RETURN QUERY SELECT true, NULL::TEXT;
END;
$$;

-- Grant execute permissions for authenticated users
GRANT EXECUTE ON FUNCTION public.reserve_product_stock_safe(UUID, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_variant_stock_safe(UUID, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ship_order_stock(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_order_stock(UUID) TO authenticated;
