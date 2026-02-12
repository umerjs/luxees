-- Atomic Inventory Updates
-- Created on: 2026-02-12 12:33:49

CREATE OR REPLACE FUNCTION increment_product_stock(p_product_id UUID, p_quantity_change INT)
RETURNS INT AS $$
DECLARE
  new_stock INT;
BEGIN
  UPDATE products
  SET stock = GREATEST(0, stock + p_quantity_change)
  WHERE id = p_product_id
  RETURNING stock INTO new_stock;
  RETURN new_stock;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION increment_variant_stock(p_variant_id UUID, p_quantity_change INT)
RETURNS INT AS $$
DECLARE
  new_stock INT;
BEGIN
  UPDATE product_variants
  SET stock = GREATEST(0, stock + p_quantity_change)
  WHERE id = p_variant_id
  RETURNING stock INTO new_stock;
  RETURN new_stock;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
