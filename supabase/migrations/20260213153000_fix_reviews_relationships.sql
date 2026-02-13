-- Add missing foreign key constraint for the reviews table
-- 1. Link reviews.product_id to products.id
ALTER TABLE public.reviews
ADD CONSTRAINT reviews_product_id_fkey
FOREIGN KEY (product_id)
REFERENCES public.products(id)
ON DELETE CASCADE;
