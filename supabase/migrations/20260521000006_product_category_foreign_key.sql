-- Add a foreign key from products.category to categories.slug
-- This ensures referential integrity: every product's category must
-- correspond to an existing category slug.

-- First, ensure any product categories that don't exist yet are created
INSERT INTO public.categories (name, slug, description)
SELECT DISTINCT
  p.category,
  p.category,
  'Auto-created from existing product data'
FROM public.products p
WHERE p.category IS NOT NULL
  AND p.category <> ''
  AND NOT EXISTS (
    SELECT 1 FROM public.categories c WHERE c.slug = p.category
  );

-- Now add the FK constraint (slug already has a UNIQUE constraint)
ALTER TABLE public.products
  ADD CONSTRAINT products_category_fkey
    FOREIGN KEY (category)
    REFERENCES public.categories(slug)
    ON DELETE RESTRICT;
