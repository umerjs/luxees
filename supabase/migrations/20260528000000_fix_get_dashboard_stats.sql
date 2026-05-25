-- Fix: get_dashboard_stats RPC referenced non-existent products.is_active column

CREATE OR REPLACE FUNCTION public.get_dashboard_stats()
RETURNS json
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT json_build_object(
    'total_orders',    (SELECT COUNT(*) FROM public.orders),
    'pending_orders',  (SELECT COUNT(*) FROM public.orders WHERE status = 'pending'),
    'total_revenue',   (SELECT COALESCE(SUM(total_amount), 0) FROM public.orders
                        WHERE status NOT IN ('cancelled', 'refunded')),
    'total_products',  (SELECT COUNT(*) FROM public.products),
    'total_customers', (SELECT COUNT(*) FROM auth.users),
    'low_stock',       (SELECT COUNT(*) FROM public.inventory WHERE quantity < 10)
  )
$$;

GRANT EXECUTE ON FUNCTION public.get_dashboard_stats TO authenticated;
