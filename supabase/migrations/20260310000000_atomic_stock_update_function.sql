-- Create atomic stock update function
CREATE OR REPLACE FUNCTION update_product_stock(
  p_product_id UUID,
  p_change INTEGER
)
RETURNS TABLE(id UUID, stock INTEGER) AS $$
BEGIN
  RETURN QUERY
  UPDATE products
  SET 
    stock = GREATEST(0, stock + p_change),
    updated_at = NOW()
  WHERE products.id = p_product_id
  RETURNING products.id, products.stock;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_product_stock(UUID, INTEGER) TO authenticated;
