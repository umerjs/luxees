
-- Employee notes table for admin notes/performance tracking
CREATE TABLE public.employee_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_user_id UUID NOT NULL,
  author_user_id UUID NOT NULL,
  note TEXT NOT NULL,
  note_type TEXT NOT NULL DEFAULT 'general',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add active status to user_roles
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;

-- Add hired_from_application column to track origin
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS hired_from_application_id UUID REFERENCES public.job_applications(id);

-- Enable RLS on employee_notes
ALTER TABLE public.employee_notes ENABLE ROW LEVEL SECURITY;

-- Only admins can manage employee notes
CREATE POLICY "Admins can manage employee notes"
  ON public.employee_notes
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Employees can view their own notes
CREATE POLICY "Employees can view their own notes"
  ON public.employee_notes
  FOR SELECT
  USING (is_owner(employee_user_id));

-- Trigger for updated_at
CREATE TRIGGER update_employee_notes_updated_at
  BEFORE UPDATE ON public.employee_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
