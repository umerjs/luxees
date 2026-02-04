-- Add missing employee roles to the app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'delivery';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'warehouse';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'support';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'product_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'content_creator';