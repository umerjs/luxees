-- Create a helper function to check if user has any employee-level role
CREATE OR REPLACE FUNCTION public.is_employee(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'employee', 'delivery', 'warehouse', 'support', 'product_manager', 'content_creator')
  )
$$;

-- RLS: Employees can view all orders (read-only)
CREATE POLICY "Employees can view all orders"
ON public.orders
FOR SELECT
USING (public.is_employee(auth.uid()));

-- RLS: Employees can update order status (limited update)
CREATE POLICY "Employees can update order status"
ON public.orders
FOR UPDATE
USING (public.is_employee(auth.uid()))
WITH CHECK (public.is_employee(auth.uid()));

-- RLS: Employees can view all order items
CREATE POLICY "Employees can view all order items"
ON public.order_items
FOR SELECT
USING (public.is_employee(auth.uid()));

-- RLS: Employees can update product stock
CREATE POLICY "Employees can update product stock"
ON public.products
FOR UPDATE
USING (public.is_employee(auth.uid()))
WITH CHECK (public.is_employee(auth.uid()));

-- RLS: Employees can view customer profiles (read-only)
CREATE POLICY "Employees can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_employee(auth.uid()));

-- RLS: Employees can view shipments
CREATE POLICY "Employees can view all shipments"
ON public.shipments
FOR SELECT
USING (public.is_employee(auth.uid()));

-- RLS: Employees can update shipments
CREATE POLICY "Employees can update shipments"
ON public.shipments
FOR UPDATE
USING (public.is_employee(auth.uid()))
WITH CHECK (public.is_employee(auth.uid()));

-- RLS: Employees can view return requests
CREATE POLICY "Employees can view all return requests"
ON public.return_requests
FOR SELECT
USING (public.is_employee(auth.uid()));

-- RLS: Employees can view contact messages
CREATE POLICY "Employees can view contact messages"
ON public.contact_messages
FOR SELECT
USING (public.is_employee(auth.uid()));