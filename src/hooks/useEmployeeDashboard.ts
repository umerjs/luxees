import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface RecentOrder {
    id: string;
    order_number: string;
    status: string;
    total_amount: number;
    created_at: string;
}

interface LowStockProduct {
    id: string;
    name: string;
    stock: number;
    category: string;
}

export const useEmployeeDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    const [stats, setStats] = useState({
        todayOrdersCount: 0,
        pendingOrdersCount: 0,
        lowStockProducts: [] as LowStockProduct[],
        recentOrders: [] as RecentOrder[],
    });

    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const { data, error } = await supabase.functions.invoke("get-dashboard-stats");

            if (error) throw error;

            setStats({
                todayOrdersCount: data.todayOrdersCount,
                pendingOrdersCount: data.pendingOrdersCount,
                lowStockProducts: data.lowStockProducts,
                recentOrders: data.recentOrders,
            });
        } catch (err: any) {
            console.error("Dashboard error:", err);
            setError(err);
            toast.error("Failed to load dashboard: " + err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good Morning";
        if (hour < 18) return "Good Afternoon";
        return "Good Evening";
    };

    return {
        ...stats,
        loading,
        error,
        refresh: fetchDashboardData,
        getGreeting,
    };
};
