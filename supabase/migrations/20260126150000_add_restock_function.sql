-- Create a function to atomically complete a return and restock items
CREATE OR REPLACE FUNCTION public.complete_return_and_restock(p_return_id UUID, p_admin_id UUID)
RETURNS VOID AS $$
DECLARE
    v_item RECORD;
    v_variant_id UUID;
    v_current_status TEXT;
BEGIN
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
            VALUES (v_item.product_id, v_variant_id, v_item.quantity, 'return', p_admin_id, 'Restocked from return ' || p_return_id);
        ELSE
            -- Update main product stock
            UPDATE public.products
            SET stock = COALESCE(stock, 0) + v_item.quantity
            WHERE id = v_item.product_id;

            -- Record adjustment
            INSERT INTO public.inventory_adjustments (product_id, quantity_change, reason, admin_user_id, notes)
            VALUES (v_item.product_id, v_item.quantity, 'return', p_admin_id, 'Restocked from return ' || p_return_id);
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users (admin check should be done in app or via RLS)
GRANT EXECUTE ON FUNCTION public.complete_return_and_restock(UUID, UUID) TO authenticated;
