-- Fix Function Search Path Mutable
ALTER FUNCTION public.decrement_product_stock_safe(p_product_id uuid, p_quantity_change integer) SET search_path = '';
ALTER FUNCTION public.decrement_variant_stock_safe(p_variant_id uuid, p_quantity_change integer) SET search_path = '';
ALTER FUNCTION public.increment_product_stock(p_product_id uuid, p_quantity_change integer) SET search_path = '';
ALTER FUNCTION public.increment_variant_stock(p_variant_id uuid, p_quantity_change integer) SET search_path = '';
ALTER FUNCTION public.is_sensitive_value(value text) SET search_path = '';
ALTER FUNCTION public.update_product_stock(p_product_id uuid, p_change integer) SET search_path = '';
ALTER FUNCTION public.verify_password_reset_otp(p_email text, p_code_hash text) SET search_path = '';

-- Fix RLS Enabled No Policy (Idempotent)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Service role full access on rate_limits' AND tablename = 'rate_limits'
    ) THEN
        CREATE POLICY "Service role full access on rate_limits" ON public.rate_limits FOR ALL TO service_role USING (true) WITH CHECK (true);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Service role full access on security_settings' AND tablename = 'security_settings'
    ) THEN
        CREATE POLICY "Service role full access on security_settings" ON public.security_settings FOR ALL TO service_role USING (true) WITH CHECK (true);
    END IF;
END $$;
