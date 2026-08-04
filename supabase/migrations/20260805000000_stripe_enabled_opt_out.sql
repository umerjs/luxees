-- Per-product Stripe eligibility is now opt-out: products stay card-payable
-- unless an admin explicitly disables Stripe for them.
UPDATE public.products
SET stripe_enabled = true
WHERE stripe_enabled IS NULL OR stripe_enabled = false;

ALTER TABLE public.products
ALTER COLUMN stripe_enabled SET DEFAULT true;
