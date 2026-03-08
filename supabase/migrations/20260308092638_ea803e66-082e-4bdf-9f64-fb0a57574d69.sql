
-- Make job_posting_id nullable for general applications
ALTER TABLE public.job_applications ALTER COLUMN job_posting_id DROP NOT NULL;
