-- Migration to add role-based access control (RLS) for new employee roles

-- ORDERS TABLE POLICIES
-- 1. Warehouse staff can view all orders to manage packing/shipping
CREATE POLICY "Warehouse staff can view all orders"
ON public.orders
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'warehouse'::public.app_role));

-- 2. Warehouse staff can update order status (e.g., to 'processing' or 'shipped')
CREATE POLICY "Warehouse staff can update order status"
ON public.orders
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'warehouse'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'warehouse'::public.app_role));

-- 3. Delivery agents can view orders assigned to them
CREATE POLICY "Delivery agents can view assigned orders"
ON public.orders
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.order_assignments
        WHERE order_assignments.order_id = orders.id
        AND order_assignments.employee_id = auth.uid()
        AND order_assignments.is_current = true
    )
);

-- 4. Support staff can view all orders to assist customers
CREATE POLICY "Support staff can view all orders"
ON public.orders
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'support'::public.app_role));

-- PROFILES TABLE POLICIES
-- 1. Support staff can view all profiles to help customers
CREATE POLICY "Support staff can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'support'::public.app_role));

-- 2. Warehouse/Delivery can view profiles of customers for orders they are handling
-- (This might be too complex for a single policy if we want strictness, 
-- but support seeing all is usually standard for 'support' role).
-- For now, let's allow delivery/warehouse to see basic profile info of order owners.
CREATE POLICY "Logistics staff can view order owner profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.user_id = profiles.id
        AND (
            public.has_role(auth.uid(), 'warehouse'::public.app_role)
            OR EXISTS (
                SELECT 1 FROM public.order_assignments
                WHERE order_assignments.order_id = orders.id
                AND order_assignments.employee_id = auth.uid()
            )
        )
    )
);

-- PRODUCTS TABLE POLICIES
-- 1. Product managers can manage all product fields
CREATE POLICY "Product managers can manage products"
ON public.products
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'product_manager'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'product_manager'::public.app_role));

-- 2. Content creators can update product details (but maybe not delete or insert new ones?)
-- For now, let's allow full update.
CREATE POLICY "Content creators can update products"
ON public.products
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'content_creator'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'content_creator'::public.app_role));

-- 3. Warehouse staff can update stock levels
CREATE POLICY "Warehouse staff can update product stock"
ON public.products
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'warehouse'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'warehouse'::public.app_role));
