-- Add ON DELETE CASCADE for product_images foreign key
-- Ensures deleting a product also removes its images automatically

ALTER TABLE public.product_images
  DROP CONSTRAINT IF EXISTS product_images_product_id_fkey,
  ADD CONSTRAINT product_images_product_id_fkey
    FOREIGN KEY (product_id)
    REFERENCES public.products(id)
    ON DELETE CASCADE;
