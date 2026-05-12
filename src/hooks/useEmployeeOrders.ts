import { useState, useCallback, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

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
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
    const [loadingItems, setLoadingItems] = useState(false);

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("orders")
                .select("id, order_number, status, total_amount, created_at, shipping_city, shipping_state, tracking_number, notes")
                .order("created_at", { ascending: false })
                .limit(200);

            if (error) throw error;
            setOrders(data || []);
        } catch (error: any) {
            toast.error("Failed to load orders: " + error.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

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

    const updateOrderStatus = async (orderId: string, newStatus: string) => {
        try {
            const updateData: Database["public"]["Tables"]["orders"]["Update"] = { status: newStatus };
            if (newStatus === "shipped") updateData.shipped_at = new Date().toISOString();
            if (newStatus === "delivered") updateData.delivered_at = new Date().toISOString();

            const { error } = await supabase
                .from("orders")
                .update(updateData)
                .eq("id", orderId);

            if (error) throw error;
            toast.success(`Order updated to ${newStatus}`);
            fetchOrders();
            if (selectedOrder?.id === orderId) {
                setSelectedOrder({ ...selectedOrder, status: newStatus });
            }
        } catch (error: any) {
            toast.error("Failed to update: " + error.message);
        }
    };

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
        loading,
        search,
        setSearch,
        activeTab,
        setActiveTab,
        selectedOrder,
        setSelectedOrder,
        orderItems,
        loadingItems,
        viewOrder,
        updateOrderStatus,
        refresh: fetchOrders,
    };
};
