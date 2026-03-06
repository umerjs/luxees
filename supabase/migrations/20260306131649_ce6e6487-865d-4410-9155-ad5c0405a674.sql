
-- Create delivery_assignments table
CREATE TABLE public.delivery_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  delivery_user_id UUID NOT NULL,
  assigned_by UUID,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  picked_up_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'assigned',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(order_id)
);

-- Enable RLS
ALTER TABLE public.delivery_assignments ENABLE ROW LEVEL SECURITY;

-- Admins can manage all assignments
CREATE POLICY "Admins can manage delivery assignments"
  ON public.delivery_assignments FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Delivery users can view their own assignments
CREATE POLICY "Delivery users can view own assignments"
  ON public.delivery_assignments FOR SELECT
  USING (delivery_user_id = auth.uid());

-- Delivery users can update their own assignments
CREATE POLICY "Delivery users can update own assignments"
  ON public.delivery_assignments FOR UPDATE
  USING (delivery_user_id = auth.uid())
  WITH CHECK (delivery_user_id = auth.uid());

-- Employees can view all assignments
CREATE POLICY "Employees can view all assignments"
  ON public.delivery_assignments FOR SELECT
  USING (is_employee(auth.uid()));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_assignments;
