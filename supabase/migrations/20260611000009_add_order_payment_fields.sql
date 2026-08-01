-- Phase 4: real payment_method / payment_status on orders.
-- Previously the admin panel derived "Paid"/"Refunded"/"Pending" from
-- fulfillment status; nothing stored how/whether the customer actually paid.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_method_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_method_check
      CHECK (payment_method IN ('stripe', 'cod'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_status_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('unpaid', 'paid', 'refunded', 'failed'));
  END IF;
END $$;

-- Backfill legacy orders: every order predating this migration was COD.
UPDATE public.orders
SET payment_method = 'cod'
WHERE payment_method IS NULL;

-- Legacy delivered COD orders: cash was collected at delivery.
UPDATE public.orders
SET payment_status = 'paid'
WHERE payment_method = 'cod'
  AND status = 'delivered'
  AND payment_status = 'unpaid';

-- COD orders collect cash at delivery, so flip payment_status to 'paid'
-- the moment a COD order is marked delivered (covers every code path that
-- transitions status).
CREATE OR REPLACE FUNCTION public.set_cod_paid_on_delivery()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.payment_method = 'cod'
     AND NEW.status = 'delivered'
     AND NEW.payment_status IS DISTINCT FROM 'paid' THEN
    NEW.payment_status := 'paid';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cod_paid_on_delivery ON public.orders;
CREATE TRIGGER trg_cod_paid_on_delivery
  BEFORE UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_cod_paid_on_delivery();
