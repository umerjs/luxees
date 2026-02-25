-- =============================================================================
-- Security Hardening Migration - Part 2 (Audit Fixes)
-- =============================================================================

-- HIGH-002: Add stripe_session_id to orders for reliable deduplication
ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS stripe_session_id TEXT UNIQUE;

CREATE INDEX IF NOT EXISTS idx_orders_stripe_session_id ON public.orders(stripe_session_id);

-- HIGH-004: Add code_hash to password_reset_codes (replaces plaintext code)
ALTER TABLE public.password_reset_codes
ADD COLUMN IF NOT EXISTS code_hash TEXT;

-- We can drop the plain code column or make it nullable for transition
ALTER TABLE public.password_reset_codes
ALTER COLUMN code DROP NOT NULL;

-- Create function for password reset verification
CREATE OR REPLACE FUNCTION verify_password_reset_otp(p_email TEXT, p_code_hash TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_is_valid BOOLEAN;
BEGIN
    UPDATE public.password_reset_codes
    SET used = true
    WHERE email = p_email 
    AND code_hash = p_code_hash
    AND used = false
    AND expires_at > NOW()
    RETURNING true INTO v_is_valid;
    
    RETURN COALESCE(v_is_valid, false);
END;
$$;

-- MED-008: Atomic checkout stock decrement to prevent oversell (TOCTOU)
CREATE OR REPLACE FUNCTION decrement_product_stock_safe(p_product_id UUID, p_quantity_change INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Try to decrement stock only if sufficient stock exists
    UPDATE public.products 
    SET stock = stock - p_quantity_change
    WHERE id = p_product_id AND stock >= p_quantity_change;
    
    -- Returns true if row was updated (stock was sufficient), false otherwise
    RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION decrement_variant_stock_safe(p_variant_id UUID, p_quantity_change INT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Try to decrement variant stock only if sufficient stock exists
    UPDATE public.product_variants 
    SET stock = stock - p_quantity_change
    WHERE id = p_variant_id AND stock >= p_quantity_change;
    
    -- Returns true if row was updated
    RETURN FOUND;
END;
$$;
