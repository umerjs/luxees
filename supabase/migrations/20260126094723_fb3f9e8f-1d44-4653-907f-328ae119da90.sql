-- Create a secure function to track orders by order number and email
-- This bypasses RLS to allow anyone to track their order with correct credentials
CREATE OR REPLACE FUNCTION public.track_order_by_credentials(
  p_order_number TEXT,
  p_email TEXT
)
RETURNS TABLE (
  id UUID,
  order_number TEXT,
  status TEXT,
  total_amount NUMERIC,
  subtotal NUMERIC,
  shipping_cost NUMERIC,
  tax_amount NUMERIC,
  discount_amount NUMERIC,
  tracking_number TEXT,
  shipping_address_line1 TEXT,
  shipping_address_line2 TEXT,
  shipping_city TEXT,
  shipping_state TEXT,
  shipping_postal_code TEXT,
  shipping_country TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  order_items JSONB,
  shipment JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order RECORD;
BEGIN
  -- Find user by email in profiles
  SELECT p.id INTO v_user_id
  FROM profiles p
  WHERE LOWER(p.email) = LOWER(p_email);
  
  IF v_user_id IS NULL THEN
    RETURN; -- Return empty if email not found
  END IF;
  
  -- Find order by order_number and user_id
  SELECT o.* INTO v_order
  FROM orders o
  WHERE o.order_number = p_order_number
    AND o.user_id = v_user_id;
  
  IF v_order IS NULL THEN
    RETURN; -- Return empty if order not found
  END IF;
  
  -- Return order with items and shipment
  RETURN QUERY
  SELECT 
    v_order.id,
    v_order.order_number,
    v_order.status,
    v_order.total_amount,
    v_order.subtotal,
    v_order.shipping_cost,
    v_order.tax_amount,
    v_order.discount_amount,
    v_order.tracking_number,
    v_order.shipping_address_line1,
    v_order.shipping_address_line2,
    v_order.shipping_city,
    v_order.shipping_state,
    v_order.shipping_postal_code,
    v_order.shipping_country,
    v_order.created_at,
    v_order.updated_at,
    v_order.shipped_at,
    v_order.delivered_at,
    (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', oi.id,
        'product_name', oi.product_name,
        'quantity', oi.quantity,
        'price', oi.price,
        'size', oi.size,
        'color', oi.color
      )), '[]'::jsonb)
      FROM order_items oi
      WHERE oi.order_id = v_order.id
    ) AS order_items,
    (
      SELECT jsonb_build_object(
        'id', s.id,
        'tracking_number', s.tracking_number,
        'carrier', s.carrier,
        'status', s.status,
        'shipped_at', s.shipped_at,
        'delivered_at', s.delivered_at
      )
      FROM shipments s
      WHERE s.order_id = v_order.id
      LIMIT 1
    ) AS shipment;
END;
$$;