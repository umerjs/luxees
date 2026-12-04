-- Migration to create support_tickets table and seed initial data

-- 1. Create support_tickets table
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    subject text NOT NULL,
    description text,
    status text DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved', 'closed')),
    priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    category text,
    assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Indices
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON public.support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to ON public.support_tickets(assigned_to);

-- Enable RLS
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- RLS Policies for support_tickets
DROP POLICY IF EXISTS "Admins can manage all tickets" ON public.support_tickets;
CREATE POLICY "Admins can manage all tickets"
ON public.support_tickets
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Support staff can manage all tickets" ON public.support_tickets;
CREATE POLICY "Support staff can manage all tickets"
ON public.support_tickets
TO authenticated
USING (public.has_role(auth.uid(), 'support'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'support'::public.app_role));

DROP POLICY IF EXISTS "Users can view and create their own tickets" ON public.support_tickets;
CREATE POLICY "Users can view and create their own tickets"
ON public.support_tickets
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS tr_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER tr_support_tickets_updated_at
    BEFORE UPDATE ON public.support_tickets
    FOR EACH ROW
    EXECUTE FUNCTION update_order_assignments_updated_at();

-- 2. SEED DATA (Operational placeholders — only when the target user exists)
INSERT INTO public.support_tickets (user_id, subject, description, priority, category)
SELECT u.id, v.subject, v.description, v.priority, v.category
FROM auth.users u
CROSS JOIN (
  VALUES
    ('Order not received', 'My order #9021 was supposed to arrive yesterday.', 'high', 'delivery'),
    ('Damaged item', 'The necklace I received has a broken clasp.', 'medium', 'product'),
    ('Sizing inquiry', 'Do the leather jackets run small?', 'low', 'inquiry')
) AS v(subject, description, priority, category)
WHERE u.id = '5a45818e-49b1-402a-a698-9a9af35a2cb2';

INSERT INTO public.order_assignments (order_id, employee_id, status, notes)
SELECT o.id, '5a45818e-49b1-402a-a698-9a9af35a2cb2', 'assigned', 'First assignment for the new system'
FROM public.orders o
WHERE o.id = '0c6407ae-efec-4812-b79b-8c0a1e30fc70'
  AND EXISTS (SELECT 1 FROM auth.users WHERE id = '5a45818e-49b1-402a-a698-9a9af35a2cb2')
ON CONFLICT DO NOTHING;
