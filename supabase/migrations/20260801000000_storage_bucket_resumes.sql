-- =============================================================================
-- Storage bucket for non-image assets
-- All images (product, blog, advertisements, etc.) are served by Cloudinary.
-- This migration creates the private bucket used to store job-application
-- resumes (PDFs/DOC/DOCX), which are not images.
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  false,
  5242880, -- 5MB (matches edge function limit)
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

DROP POLICY IF EXISTS "Public SELECT resumes" ON storage.objects;
DROP POLICY IF EXISTS "Auth SELECT resumes" ON storage.objects;

-- No public read: resumes are private.
-- Admins download resumes client-side (AdminJobApplications.tsx) -> authenticated SELECT.
CREATE POLICY "Auth SELECT resumes"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'resumes');

-- Uploads/deletes are handled server-side by the submit-job-application edge
-- function using the service role, which bypasses RLS, so no INSERT/UPDATE/
-- DELETE policies are needed here.
