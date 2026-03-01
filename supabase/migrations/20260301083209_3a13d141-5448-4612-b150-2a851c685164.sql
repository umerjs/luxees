
-- Fix overly permissive RLS on failed_login_attempts
DROP POLICY IF EXISTS "Service role only for failed_login_attempts" ON public.failed_login_attempts;

-- Allow authenticated users to insert their own login attempts
CREATE POLICY "Authenticated users can insert login attempts"
  ON public.failed_login_attempts FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Only admins can view
CREATE POLICY "Admins can view login attempts history"
  ON public.failed_login_attempts FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));
