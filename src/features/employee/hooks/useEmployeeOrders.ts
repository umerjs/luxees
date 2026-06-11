import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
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
    const [search, setSearch] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
    const [loadingItems, setLoadingItems] = useState(false);

    const ordersQuery = useQuery({
        queryKey: ["employee", "orders"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("orders")
                .select("id, order_number, status, total_amount, created_at, shipping_city, shipping_state, tracking_number, notes")
                .order("created_at", { ascending: false })
                .limit(200);

            if (error) throw error;
            return (data || []) as Order[];
        },
        staleTime: 10_000,
    });

    const viewOrder = async (order: Order) => {
        setSelectedOrder(order);
        setLoadingItems(true);
        try {
            const { data, error } = await supabase
                .from("order_items")
                .select("id, product_name, quantity, price, size, color")
                .eq("order_id", order.id);

            if (error) throw error;
            setOrderItems(data || []);
        } catch {
            toast.error("Failed to load order items");
        } finally {
            setLoadingItems(false);
        }
    };

    const updateOrderStatus = useMutation({
        mutationFn: async ({ orderId, newStatus }: { orderId: string; newStatus: string }) => {
            const updateData: Database["public"]["Tables"]["orders"]["Update"] = { status: newStatus };
            if (newStatus === "shipped") updateData.shipped_at = new Date().toISOString();
            if (newStatus === "delivered") updateData.delivered_at = new Date().toISOString();

            const { error } = await supabase
                .from("orders")
                .update(updateData)
                .eq("id", orderId);

            if (error) throw error;
            return { orderId, newStatus };
        },
        onSuccess: ({ orderId, newStatus }) => {
            toast.success(`Order updated to ${newStatus}`);
            queryClient.invalidateQueries({ queryKey: ["employee", "orders"] });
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
        orderItems,
        loadingItems,
        viewOrder,
        updateOrderStatus: updateOrderStatus.mutate,
        refresh: () => ordersQuery.refetch(),
    };
};
