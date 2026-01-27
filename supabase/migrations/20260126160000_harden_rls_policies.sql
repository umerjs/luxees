-- 1. Drop insecure or conflicting policies
DROP POLICY IF EXISTS "Require authentication for all cart_items operations" ON public.cart_items;
DROP POLICY IF EXISTS "Require authentication for all customer_addresses operations" ON public.customer_addresses;
DROP POLICY IF EXISTS "Require authentication for all favorites operations" ON public.favorites;
DROP POLICY IF EXISTS "Require authentication for all notification_preferences operati" ON public.notification_preferences;
DROP POLICY IF EXISTS "Require authentication for all notifications operations" ON public.notifications;
DROP POLICY IF EXISTS "Require authentication for all orders operations" ON public.orders;
DROP POLICY IF EXISTS "Require authentication for all profile operations" ON public.profiles;
DROP POLICY IF EXISTS "Require authentication for all reviews operations" ON public.reviews;
DROP POLICY IF EXISTS "Require authentication for all user_2fa_settings operations" ON public.user_2fa_settings;

DROP POLICY IF EXISTS "Users can manage their own cart items" ON public.cart_items;
DROP POLICY IF EXISTS "Users can manage their own addresses" ON public.customer_addresses;
DROP POLICY IF EXISTS "Users can manage their own favorites" ON public.favorites;
DROP POLICY IF EXISTS "Users can manage their own notification preferences" ON public.notification_preferences;
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can manage their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can manage their own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users can manage their own 2fa settings" ON public.user_2fa_settings;
DROP POLICY IF EXISTS "Users can view their own return requests" ON public.return_requests;
DROP POLICY IF EXISTS "Users can insert their own return requests" ON public.return_requests;
DROP POLICY IF EXISTS "Users can view their own return items" ON public.return_items;
DROP POLICY IF EXISTS "Users can insert their own return items" ON public.return_items;

-- 2. Implement secure user-specific policies

-- cart_items
CREATE POLICY "Users can manage their own cart items" 
ON public.cart_items 
FOR ALL 
TO authenticated 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- customer_addresses
CREATE POLICY "Users can manage their own addresses" 
ON public.customer_addresses 
FOR ALL 
TO authenticated 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- favorites
CREATE POLICY "Users can manage their own favorites" 
ON public.favorites 
FOR ALL 
TO authenticated 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- notification_preferences
CREATE POLICY "Users can manage their own notification preferences" 
ON public.notification_preferences 
FOR ALL 
TO authenticated 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications 
FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- orders
CREATE POLICY "Users can view their own orders" 
ON public.orders 
FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

-- profiles
CREATE POLICY "Users can manage their own profile" 
ON public.profiles 
FOR ALL 
TO authenticated 
USING (auth.uid() = id) 
WITH CHECK (auth.uid() = id);

-- reviews
CREATE POLICY "Users can manage their own reviews" 
ON public.reviews 
FOR ALL 
TO authenticated 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- user_2fa_settings
CREATE POLICY "Users can manage their own 2fa settings" 
ON public.user_2fa_settings 
FOR ALL 
TO authenticated 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

-- return_requests
CREATE POLICY "Users can view their own return requests"
ON public.return_requests
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own return requests"
ON public.return_requests
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- return_items
CREATE POLICY "Users can view their own return items"
ON public.return_items
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.return_requests
    WHERE public.return_requests.id = public.return_items.return_request_id
    AND public.return_requests.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own return items"
ON public.return_items
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.return_requests
    WHERE public.return_requests.id = public.return_items.return_request_id
    AND public.return_requests.user_id = auth.uid()
  )
);
