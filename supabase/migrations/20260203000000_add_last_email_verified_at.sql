-- Add last_email_verified_at column to profiles table
-- This tracks when users last verified their email for periodic re-verification

ALTER TABLE public.profiles 
ADD COLUMN last_email_verified_at timestamp with time zone;

-- Set initial value for existing users to their created_at date
-- This prevents forcing all existing users to verify immediately
UPDATE public.profiles 
SET last_email_verified_at = created_at 
WHERE last_email_verified_at IS NULL;

-- Add index for efficient querying
CREATE INDEX idx_profiles_last_email_verified_at 
ON public.profiles(last_email_verified_at);

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.last_email_verified_at IS 'Timestamp of when the user last verified their email address. Used for periodic re-verification requirements.';
