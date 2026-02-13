-- migration: 20260213140500_fix_product_category_relation.sql

-- 1. Ensure all categories are lowercase in products table to match slugs
UPDATE public.products SET category = lower(category);

-- 2. Add foreign key constraint to link products.category to categories.slug
-- This allows PostgREST to perform automatic joins
ALTER TABLE public.products
ADD CONSTRAINT products_category_fkey
FOREIGN KEY (category)
REFERENCES public.categories(slug)
ON UPDATE CASCADE;
