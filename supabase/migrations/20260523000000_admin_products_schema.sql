-- =============================================================================
-- Phase 2: Admin Products Schema — idempotent migration
-- Adapts existing `products` and `product_images` tables to the target schema
-- while preserving all existing data.
-- =============================================================================

-- 1. PRODUCTS TABLE — add missing columns
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS slug text UNIQUE,
  ADD COLUMN IF NOT EXISTS main_image text;

-- Populate slug from name (url-safe) for existing rows
UPDATE public.products
SET slug = lower(regexp_replace(coalesce(name, 'product-' || id), '[^a-zA-Z0-9]+', '-', 'g'))
WHERE slug IS NULL;

-- Make slug NOT NULL after backfill
ALTER TABLE public.products
  ALTER COLUMN slug SET NOT NULL;

-- Add an alias `title` as a view-compatible name (name already exists)
-- We don't rename `name` to avoid breaking existing queries; create a synonym via comment.
COMMENT ON COLUMN public.products.name IS 'title — acts as product title';

-- Index on slug for fast lookups
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);

-- Index on main_image for filtered queries
CREATE INDEX IF NOT EXISTS idx_products_main_image ON public.products (main_image)
  WHERE main_image IS NOT NULL;


-- 2. PRODUCT_IMAGES TABLE — add/rename columns
-- Rename "position" to sort_order (PostgreSQL requires using the quoted name)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'product_images' AND column_name = 'position'
  ) THEN
    ALTER TABLE public.product_images RENAME COLUMN "position" TO sort_order;
  ELSE
    ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
  END IF;
END $$;

ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS storage_path text;

-- Backfill storage_path from image_url for existing rows
-- This is best-effort: extracts the path after /public/product-images/ or /object/public/product-images/
UPDATE public.product_images
SET storage_path = regexp_replace(
  image_url,
  '^.*?(?:/object/public/|/public/)' || 'product-images' || '/',
  '',
  'g'
)
WHERE storage_path IS NULL AND image_url LIKE '%product-images%';

-- Ensure is_main exists (safe to run even if the 20260522000001 migration already ran)
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS is_main boolean NOT NULL DEFAULT false;

-- Ensure at most one main image per product
DROP INDEX IF EXISTS idx_product_images_one_main_per_product;
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_one_main_per_product
  ON public.product_images (product_id) WHERE is_main = true;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images (product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_sort_order ON public.product_images (product_id, sort_order);


-- 3. HELPER FUNCTION: promote the next image to main when the current main is deleted
CREATE OR REPLACE FUNCTION public.promote_next_product_image(
  p_product_id uuid,
  p_exclude_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.product_images
  SET is_main = true
  WHERE id = (
    SELECT id FROM public.product_images
    WHERE product_id = p_product_id AND id <> p_exclude_id
    ORDER BY sort_order ASC, created_at ASC
    LIMIT 1
  );
END;
$$;

-- 4. TRIGGER: keep products.main_image in sync when product_images.is_main changes
CREATE OR REPLACE FUNCTION public.sync_product_main_image()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.is_main THEN
      UPDATE public.products
      SET main_image = NEW.image_url,
          updated_at = now()
      WHERE id = NEW.product_id;

      -- Unset any other main image for this product
      UPDATE public.product_images
      SET is_main = false
      WHERE product_id = NEW.product_id
        AND id <> NEW.id
        AND is_main = true;
    END IF;

    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.is_main THEN
      -- Promote the next image (lowest sort_order) to main
      PERFORM public.promote_next_product_image(OLD.product_id, OLD.id);

      -- If no other images exist, clear main_image
      IF NOT EXISTS (
        SELECT 1 FROM public.product_images WHERE product_id = OLD.product_id
      ) THEN
        UPDATE public.products
        SET main_image = NULL,
            updated_at = now()
        WHERE id = OLD.product_id;
      ELSE
        -- Sync the promoted image's url
        UPDATE public.products
        SET main_image = (
          SELECT image_url FROM public.product_images
          WHERE product_id = OLD.product_id AND is_main = true
          LIMIT 1
        ),
        updated_at = now()
        WHERE id = OLD.product_id;
      END IF;
    END IF;

    RETURN OLD;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_product_main_image ON public.product_images;
CREATE TRIGGER trg_sync_product_main_image
  AFTER INSERT OR UPDATE OF is_main OR DELETE
  ON public.product_images
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_product_main_image();


-- 5. RLS POLICIES for products table
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view products" ON public.products;
CREATE POLICY "Public can view products"
  ON public.products FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  );

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  );


-- 6. RLS POLICIES for product_images table
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view product_images" ON public.product_images;
CREATE POLICY "Public can view product_images"
  ON public.product_images FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert product_images" ON public.product_images;
CREATE POLICY "Admins can insert product_images"
  ON public.product_images FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  );

DROP POLICY IF EXISTS "Admins can update product_images" ON public.product_images;
CREATE POLICY "Admins can update product_images"
  ON public.product_images FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  );

DROP POLICY IF EXISTS "Admins can delete product_images" ON public.product_images;
CREATE POLICY "Admins can delete product_images"
  ON public.product_images FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    )
  );


-- 7. Enable realtime for products table (if not already)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'products'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  END IF;
END $$;
