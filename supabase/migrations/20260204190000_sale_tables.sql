-- Create sale_settings table
CREATE TABLE IF NOT EXISTS sale_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_navbar_visible BOOLEAN DEFAULT false,
  sale_active BOOLEAN DEFAULT false,
  sale_title TEXT,
  sale_subtitle TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS for sale_settings
ALTER TABLE sale_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for sale_settings
DROP POLICY IF EXISTS "Public read access for sale_settings" ON sale_settings;
CREATE POLICY "Public read access for sale_settings" ON sale_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin full access for sale_settings" ON sale_settings;
CREATE POLICY "Admin full access for sale_settings" ON sale_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Seed default sale settings
INSERT INTO sale_settings (sale_navbar_visible, sale_active, sale_title, sale_subtitle)
SELECT false, false, 'Flash Sale', 'Up to 50% OFF — Limited Time Only!'
WHERE NOT EXISTS (SELECT 1 FROM sale_settings);


-- Create sale_banners table
CREATE TABLE IF NOT EXISTS sale_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  cta_text TEXT DEFAULT 'Shop Now',
  cta_link TEXT DEFAULT '/sale',
  bg_gradient TEXT DEFAULT 'from-red-500 via-orange-500 to-amber-500',
  badge TEXT,
  icon_type TEXT DEFAULT 'zap',
  position INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable RLS for sale_banners
ALTER TABLE sale_banners ENABLE ROW LEVEL SECURITY;

-- Create policies for sale_banners
DROP POLICY IF EXISTS "Public read access for sale_banners" ON sale_banners;
CREATE POLICY "Public read access for sale_banners" ON sale_banners
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin full access for sale_banners" ON sale_banners;
CREATE POLICY "Admin full access for sale_banners" ON sale_banners
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Add stripe_enabled column to products if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'stripe_enabled') THEN
        ALTER TABLE products ADD COLUMN stripe_enabled BOOLEAN DEFAULT true;
    END IF;
END $$;

-- Add refund_amount to return_requests if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'return_requests' AND column_name = 'refund_amount') THEN
        ALTER TABLE return_requests ADD COLUMN refund_amount NUMERIC;
    END IF;
END $$;
