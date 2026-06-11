-- =============================================================================
-- S13: Align review_moderation_log policies to use has_role() helper
--
-- The existing policies use inline `user_roles.role = 'admin'` subquery.
-- This is functionally correct but inconsistent with the rest of the
-- codebase where admin checks use the has_role() helper.
-- =============================================================================

-- Drop old policies
DROP POLICY IF EXISTS "Admins can view moderation log" ON public.review_moderation_log;
DROP POLICY IF EXISTS "Admins can insert moderation log" ON public.review_moderation_log;

-- Recreate using has_role() helper for consistency
CREATE POLICY "Admins can view moderation log"
    ON public.review_moderation_log
    FOR SELECT
    TO authenticated
    USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Admins can insert moderation log"
    ON public.review_moderation_log
    FOR INSERT
    TO authenticated
    WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
