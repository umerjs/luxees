import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { formatCurrency } from "@/shared/lib/utils";
import { toast } from "sonner";
import { useEffect } from "react";

export interface AdminOrderUpdate {
  id: string;
  order_number: string;
  status: string;
  user_id: string;
  total_amount: number;
  type: "INSERT" | "UPDATE" | "INITIAL";
  created_at?: string;
}

export const useAdminOrderTracking = (isAdmin: boolean) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["admin-order-tracking"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, status, user_id, total_amount, created_at")
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      return (data || []).map((order) => ({
        ...order,
        type: "INITIAL" as const,
      })) as AdminOrderUpdate[];
    },
    enabled: isAdmin,
    staleTime: 10_000,
  });

  useEffect(() => {
    if (!isAdmin) return;

    const channel = supabase
      .channel("admin-order-tracking-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          const newOrder = payload.new as Record<string, unknown>;
          toast("🛒 New Order Received", {
            description: `Order ${newOrder.order_number} - ${formatCurrency(Number(newOrder.total_amount) || 0)}`,
          });
          queryClient.invalidateQueries({ queryKey: ["admin-order-tracking"] });
          queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["admin-order-tracking"] });
          queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, queryClient]);

  return { recentOrders: query.data || [] };
};
