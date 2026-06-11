import { useQuery } from '@tanstack/react-query';
import { supabase } from "@/shared/lib/supabase/client";
import { useToast } from "@/shared/hooks/use-toast";
import { useEffect, useRef } from 'react';

export interface AdminOrderUpdate {
  id: string;
  order_number: string;
  status: string;
  user_id: string;
  total_amount: number;
  type: 'INSERT' | 'UPDATE' | 'INITIAL';
  created_at?: string;
}

export const useAdminOrderTracking = (isAdmin: boolean) => {
  const { toast } = useToast();
  const previousDataRef = useRef<AdminOrderUpdate[]>([]);

  const query = useQuery({
    queryKey: ['admin-order-tracking'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_number, status, user_id, total_amount, created_at')
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) throw error;
      
      return (data || []).map(order => ({
        ...order,
        type: 'INITIAL' as const
      })) as AdminOrderUpdate[];
    },
    enabled: isAdmin,
    staleTime: 10_000,
    refetchInterval: 10_000,
  });

  useEffect(() => {
    if (!query.data || query.data.length === 0) return;
    
    // Compare new data with previous to trigger toasts for new/updated orders
    if (previousDataRef.current.length > 0) {
      const prevIds = new Set(previousDataRef.current.map(o => o.id));
      const prevStatuses = new Map(previousDataRef.current.map(o => [o.id, o.status]));
      
      query.data.forEach(order => {
        if (!prevIds.has(order.id)) {
          toast({
            title: '🛒 New Order Received',
            description: `Order ${order.order_number} - $${(order.total_amount || 0).toFixed(2)}`,
          });
        }
      });
    }
    
    previousDataRef.current = query.data;
  }, [query.data, toast]);

  return { recentOrders: query.data || [] };
};
