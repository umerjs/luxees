-- Migration to add new employee roles to app_role enum

-- Safety wrapper to allow re-running (Postgres doesn't support IF NOT EXISTS for ADD VALUE directly in a simple way for enums in explicit blocks without checks)
DO $$
BEGIN
    -- Add 'delivery' role
    BEGIN
        ALTER TYPE public.app_role ADD VALUE 'delivery';
    EXCEPTION
        WHEN duplicate_object THEN null;
    END;

    -- Add 'warehouse' role
    BEGIN
        ALTER TYPE public.app_role ADD VALUE 'warehouse';
    EXCEPTION
        WHEN duplicate_object THEN null;
    END;

    -- Add 'support' role
    BEGIN
        ALTER TYPE public.app_role ADD VALUE 'support';
    EXCEPTION
        WHEN duplicate_object THEN null;
    END;

    -- Add 'product_manager' role
    BEGIN
        ALTER TYPE public.app_role ADD VALUE 'product_manager';
    EXCEPTION
        WHEN duplicate_object THEN null;
    END;

    -- Add 'content_creator' role
    BEGIN
        ALTER TYPE public.app_role ADD VALUE 'content_creator';
    EXCEPTION
        WHEN duplicate_object THEN null;
    END;
END $$;
