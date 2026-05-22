-- Add UNIQUE(product_id, storage_path) to prevent duplicate uploads
-- This is a partial index that only applies when storage_path is not null,
-- which handles legacy rows that may still have NULL storage_path after migration

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'product_images'
      AND indexname = 'idx_product_images_unique_storage_path'
  ) THEN
    CREATE UNIQUE INDEX idx_product_images_unique_storage_path
      ON public.product_images (product_id, storage_path)
      WHERE storage_path IS NOT NULL;
  END IF;
END;
$$;
