-- Migration to create order_assignments table for the Employee System

CREATE TABLE IF NOT EXISTS public.order_assignments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    employee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    status text DEFAULT 'assigned' CHECK (status IN ('assigned', 'picked_up', 'out_for_delivery', 'delivered', 'failed', 'cancelled')),
    notes text,
    assigned_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    
    -- Ensure an order can only have one active/current assignment (optional, depends on business logic)
    -- For now, let's allow history but maybe add a flag for 'current'
    is_current boolean DEFAULT true
);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_order_assignments_order_id ON public.order_assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_order_assignments_employee_id ON public.order_assignments(employee_id);
CREATE INDEX IF NOT EXISTS idx_order_assignments_status ON public.order_assignments(status);

-- Enable RLS
ALTER TABLE public.order_assignments ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Admins can do everything
CREATE POLICY "Admins can manage all assignments" 
ON public.order_assignments 
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Employees can view their own assignments
CREATE POLICY "Employees can view assigned tasks" 
ON public.order_assignments 
FOR SELECT 
TO authenticated
USING (auth.uid() = employee_id);

-- Employees can update the status of their own assignments
CREATE POLICY "Employees can update task status" 
ON public.order_assignments 
FOR UPDATE 
TO authenticated
USING (auth.uid() = employee_id)
WITH CHECK (auth.uid() = employee_id);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_order_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER tr_order_assignments_updated_at
    BEFORE UPDATE ON public.order_assignments
    FOR EACH ROW
    EXECUTE FUNCTION update_order_assignments_updated_at();
