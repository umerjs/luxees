-- Create store_settings table
CREATE TABLE IF NOT EXISTS store_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name TEXT NOT NULL DEFAULT 'Luxee Store',
  store_email TEXT,
  logo_url TEXT,
  currency TEXT DEFAULT 'PKR',
  tax_rate NUMERIC DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Create shipping_zones table
CREATE TABLE IF NOT EXISTS shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  countries TEXT[],
  regions TEXT[],
  base_price NUMERIC NOT NULL DEFAULT 0,
  weight_price NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Create payment_methods table
CREATE TABLE IF NOT EXISTS payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  enabled BOOLEAN DEFAULT false,
  config JSONB DEFAULT '{}',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- Enable RLS
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;

-- Policies
-- Store Settings: Public read, Admin write
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'store_settings' AND policyname = 'Public read access') THEN
        CREATE POLICY "Public read access" ON store_settings FOR SELECT TO public USING (true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'store_settings' AND policyname = 'Admins full access') THEN
        CREATE POLICY "Admins full access" ON store_settings FOR ALL TO authenticated USING (true);
    END IF;
END $$;

-- Shipping Zones: Public read, Admin write
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'shipping_zones' AND policyname = 'Public read access') THEN
        CREATE POLICY "Public read access" ON shipping_zones FOR SELECT TO public USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'shipping_zones' AND policyname = 'Admins full access') THEN
        CREATE POLICY "Admins full access" ON shipping_zones FOR ALL TO authenticated USING (true);
    END IF;
END $$;

-- Payment Methods: Public read, Admin write
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payment_methods' AND policyname = 'Public read access') THEN
        CREATE POLICY "Public read access" ON payment_methods FOR SELECT TO public USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payment_methods' AND policyname = 'Admins full access') THEN
        CREATE POLICY "Admins full access" ON payment_methods FOR ALL TO authenticated USING (true);
    END IF;
END $$;

-- Seed default payment methods
INSERT INTO payment_methods (name, enabled, config)
SELECT 'Cash on Delivery', true, '{"additional_fee": 0}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM payment_methods WHERE name = 'Cash on Delivery');

INSERT INTO payment_methods (name, enabled, config)
SELECT 'Stripe', false, '{"publishable_key": "", "secret_key": ""}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM payment_methods WHERE name = 'Stripe');

-- Seed default store settings
INSERT INTO store_settings (store_name, currency, tax_rate)
SELECT 'Luxee Store', 'PKR', 0
WHERE NOT EXISTS (SELECT 1 FROM store_settings);
