import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/app/providers/AuthContext";
import { sendOrderStatusEmail } from "@/shared/lib/orderEmails";
import type { Database } from "@/shared/lib/supabase/types";

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  created_at: string;
  shipping_city: string;
  shipping_state: string;
  tracking_number: string | null;
  notes: string | null;
}

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  price: number;
  size: string | null;
  color: string | null;
}

export const useEmployeeOrders = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const orderItemsQuery = useQuery({
    queryKey: ["order-items", selectedOrder?.id],
    queryFn: async () => {
      if (!selectedOrder?.id) return [];
      const { data, error } = await supabase
        .from("order_items")
        .select("id, product_name, quantity, price, size, color")
        .eq("order_id", selectedOrder.id);

      if (error) throw error;
      return (data || []) as OrderItem[];
    },
    enabled: !!selectedOrder?.id,
  });

  const ordersQuery = useQuery({
    queryKey: ["employee", "orders", user?.id],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select(
          "id, order_number, status, total_amount, created_at, shipping_city, shipping_state, tracking_number, notes",
        );

      if (user?.id) {
        query = query.or(
          `assigned_to.eq.${user.id},employee_id.eq.${user.id},status.eq.pending`,
        );
      }

      const { data, error } = await query
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;
      return (data || []) as Order[];
    },
    staleTime: 10_000,
    enabled: !!user?.id,
  });

  const viewOrder = (order: Order) => {
    setSelectedOrder(order);
  };

  const updateOrderStatus = useMutation({
    mutationFn: async ({
      orderId,
      newStatus,
    }: {
      orderId: string;
      newStatus: string;
    }) => {
      // Phase 2: run inventory adjustment first; only update status on success
      if (newStatus === "shipped") {
        const { data, error } = await supabase.rpc("ship_order_stock", {
          p_order_id: orderId,
        });
        if (error) throw error;
        if (!data?.[0]?.success) {
          throw new Error(data?.[0]?.error_message ?? "Stock update failed");
        }
      } else if (newStatus === "cancelled" || newStatus === "refunded") {
        const { data, error } = await supabase.rpc("cancel_order_stock", {
          p_order_id: orderId,
        });
        if (error) throw error;
        if (!data?.[0]?.success) {
          throw new Error(data?.[0]?.error_message ?? "Stock update failed");
        }
      }

      const updateData: Database["public"]["Tables"]["orders"]["Update"] = {
        status: newStatus,
      };
      if (newStatus === "shipped")
        updateData.shipped_at = new Date().toISOString();
      if (newStatus === "delivered")
        updateData.delivered_at = new Date().toISOString();

      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", orderId);

      if (error) throw error;

      const emailResult = await sendOrderStatusEmail(orderId, newStatus);

      return { orderId, newStatus, emailResult };
    },
    onSuccess: ({ orderId, newStatus, emailResult }) => {
      toast.success(`Order updated to ${newStatus}`);
      if (emailResult.error) {
        toast.error(`Status updated, but email failed: ${emailResult.error}`);
      } else if (emailResult.sent && emailResult.skipped) {
        toast.info("Email skipped", {
          description:
            "Customer has disabled email notifications for this update.",
        });
      } else if (emailResult.sent) {
        toast.success("Email notification sent");
      }
      queryClient.invalidateQueries({ queryKey: ["employee", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "dashboard"] });
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    },
    onError: (error: any) => {
      toast.error("Failed to update: " + error.message);
    },
  });

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        !search ||
        order.order_number.toLowerCase().includes(search.toLowerCase()) ||
        order.shipping_city?.toLowerCase().includes(search.toLowerCase());
      const matchesTab = activeTab === "all" || order.status === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [orders, search, activeTab]);

  return {
    orders,
    filteredOrders,
    loading: ordersQuery.isLoading,
    search,
    setSearch,
    activeTab,
    setActiveTab,
    selectedOrder,
    setSelectedOrder,
    orderItems: orderItemsQuery.data ?? [],
    loadingItems: orderItemsQuery.isLoading,
    orderItemsError: orderItemsQuery.error,
    viewOrder,
    updateOrderStatus: updateOrderStatus.mutate,
    refresh: () => ordersQuery.refetch(),
  };
};
