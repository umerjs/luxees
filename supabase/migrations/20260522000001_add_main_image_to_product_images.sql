-- Add is_main column to product_images table for selecting the primary product image
ALTER TABLE product_images
ADD COLUMN IF NOT EXISTS is_main boolean NOT NULL DEFAULT false;

-- Create index for main image lookups
CREATE INDEX IF NOT EXISTS idx_product_images_main
ON product_images (product_id, is_main)
WHERE is_main = true;

-- Ensure at most one main image per product (partial unique index)
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_one_main_per_product
ON product_images (product_id)
WHERE is_main = true;

-- Set the first image (lowest position) as main for existing products
UPDATE product_images
SET is_main = true
WHERE id IN (
  SELECT DISTINCT ON (product_id) id
  FROM product_images
  ORDER BY product_id, position ASC NULLS LAST, created_at ASC
);
