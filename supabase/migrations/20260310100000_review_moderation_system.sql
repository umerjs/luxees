-- Add moderation fields to reviews table
ALTER TABLE public.reviews
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
ADD COLUMN IF NOT EXISTS moderated_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS moderation_reason TEXT,
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_reviews_status ON public.reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_moderated_at ON public.reviews(moderated_at);

-- Create review_moderation_log table for audit trail
CREATE TABLE IF NOT EXISTS public.review_moderation_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  moderator_id UUID NOT NULL REFERENCES auth.users(id),
  action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'featured', 'unfeatured')),
  reason TEXT,
  previous_status TEXT,
  new_status TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for audit log
CREATE INDEX IF NOT EXISTS idx_review_moderation_log_review_id ON public.review_moderation_log(review_id);
CREATE INDEX IF NOT EXISTS idx_review_moderation_log_moderator_id ON public.review_moderation_log(moderator_id);
CREATE INDEX IF NOT EXISTS idx_review_moderation_log_created_at ON public.review_moderation_log(created_at);

-- Enable RLS
ALTER TABLE public.review_moderation_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for review_moderation_log
CREATE POLICY "Admins can view moderation log"
  ON public.review_moderation_log
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
      AND user_roles.active = true
    )
  );

CREATE POLICY "Admins can insert moderation log"
  ON public.review_moderation_log
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
      AND user_roles.active = true
    )
  );

-- Update existing reviews to approved status (backward compatibility)
UPDATE public.reviews SET status = 'approved' WHERE status IS NULL;

COMMENT ON COLUMN public.reviews.status IS 'Review moderation status: pending, approved, rejected';
COMMENT ON COLUMN public.reviews.moderated_by IS 'Admin user who moderated this review';
COMMENT ON COLUMN public.reviews.moderated_at IS 'Timestamp when review was moderated';
COMMENT ON COLUMN public.reviews.moderation_reason IS 'Reason for rejection or notes';
COMMENT ON COLUMN public.reviews.is_featured IS 'Whether this review is featured/highlighted';
COMMENT ON TABLE public.review_moderation_log IS 'Audit trail for all review moderation actions';
