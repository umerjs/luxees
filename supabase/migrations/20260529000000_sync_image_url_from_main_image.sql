-- Sync products.image_url whenever products.main_image changes.
-- Listing pages read image_url, but the admin flow only sets main_image + product_images.
--
-- 1. Update the trigger to also set image_url
-- 2. Backfill existing products

-- ── 1. UPDATE TRIGGER ──────────────────────────────────────────────────────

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
          image_url  = NEW.image_url,
          updated_at = now()
      WHERE id = NEW.product_id;

      UPDATE public.product_images
      SET is_main = false
      WHERE product_id = NEW.product_id
        AND id <> NEW.id
        AND is_main = true;
    END IF;

    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.is_main THEN
      PERFORM public.promote_next_product_image(OLD.product_id, OLD.id);

      IF NOT EXISTS (
        SELECT 1 FROM public.product_images WHERE product_id = OLD.product_id
      ) THEN
        UPDATE public.products
        SET main_image = NULL,
            image_url  = NULL,
            updated_at = now()
        WHERE id = OLD.product_id;
      ELSE
        UPDATE public.products
        SET main_image = (
          SELECT image_url FROM public.product_images
          WHERE product_id = OLD.product_id AND is_main = true
          LIMIT 1
        ),
        image_url = (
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

-- ── 2. BACKFILL existing products ─────────────────────────────────────────

UPDATE public.products
SET image_url = main_image
WHERE main_image IS NOT NULL
  AND image_url IS NULL;

