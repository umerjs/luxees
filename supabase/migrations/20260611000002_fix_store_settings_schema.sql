-- =============================================================================
-- S02: Reconcile store_settings schema collision
--
-- Migration 20260204183000 created store_settings with a columnar schema:
--   (id, store_name, store_email, logo_url, currency, tax_rate, updated_at)
--
-- Migration 20260301083158 attempted to create a key-value schema:
--   (id, key, value, created_at, updated_at)
-- but CREATE TABLE IF NOT EXISTS silently did nothing.
--
-- The app code (StoreSettingsContext.tsx) expects the key-value schema
-- with SELECT key, value. The columnar table exists but no code can
-- read or write it. This migration drops the old table and creates
-- the correct key-value table.
-- =============================================================================

-- Drop policies that reference the old store_settings table
DROP POLICY IF EXISTS "Public read access" ON public.store_settings;
DROP POLICY IF EXISTS "Admins full access" ON public.store_settings;
DROP POLICY IF EXISTS "Admins can manage store settings" ON public.store_settings;
DROP POLICY IF EXISTS "Anyone can view store settings" ON public.store_settings;

-- Drop the old columnar table
DROP TABLE IF EXISTS public.store_settings CASCADE;

-- Create key-value store_settings table (matching app code expectations)
CREATE TABLE IF NOT EXISTS public.store_settings (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    key text NOT NULL UNIQUE,
    value text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view store settings"
    ON public.store_settings FOR SELECT
    USING (true);

CREATE POLICY "Admins can manage store settings"
    ON public.store_settings FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Seed default store settings (matching StoreSettingsContext defaults)
INSERT INTO public.store_settings (key, value) VALUES
    ('store_name', 'LUXEE'),
    ('support_email', 'support@luxee.store'),
    ('sender_email', 'onboarding@resend.dev'),
    ('footer_description', 'Premium fashion for the modern lifestyle. Elevating your everyday look with timeless essentials.'),
    ('social_facebook', '#'),
    ('social_instagram', '#'),
    ('social_whatsapp', '#'),
    ('social_x', '#'),
    ('store_phone', ''),
    ('store_address', ''),
    ('cod_enabled', 'true'),
    ('stripe_enabled', 'true'),
    ('currency', 'PKR')
ON CONFLICT (key) DO NOTHING;
