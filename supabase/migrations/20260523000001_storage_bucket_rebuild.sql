-- =============================================================================
-- Phase 3: Storage bucket setup for product-images
-- Creates the bucket if missing, ensures RLS policies are correct
-- =============================================================================

-- 1. Create / update the bucket (public: true for direct object access)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB (matches client-side limit)
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

-- 2. Ensure RLS is enabled on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Drop stale policies to start clean
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own files" ON storage.objects;
DROP POLICY IF EXISTS "Public SELECT product-images" ON storage.objects;
DROP POLICY IF EXISTS "Auth INSERT product-images" ON storage.objects;
DROP POLICY IF EXISTS "Auth UPDATE product-images" ON storage.objects;
DROP POLICY IF EXISTS "Auth DELETE product-images" ON storage.objects;

-- 4. SELECT policy: anyone can read (public bucket)
CREATE POLICY "Public SELECT product-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- 5. INSERT policy: any authenticated user can upload to product-images
CREATE POLICY "Auth INSERT product-images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images');

-- 6. UPDATE policy: any authenticated user can update objects in the bucket
CREATE POLICY "Auth UPDATE product-images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images' AND auth.role() = 'authenticated')
WITH CHECK (bucket_id = 'product-images');

-- 7. DELETE policy: any authenticated user can delete from the bucket
CREATE POLICY "Auth DELETE product-images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images' AND auth.role() = 'authenticated');
