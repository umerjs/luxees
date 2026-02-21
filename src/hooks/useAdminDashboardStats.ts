import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DashboardStats {
    totalProducts: number;
    totalOrders: number;
    totalUsers: number;
    revenue: number;
    pendingOrders: number;
    lowStockProducts: number;
    todayOrders: number;
    todayRevenue: number;
    newCustomers: number;
    avgOrderValue: number;
}

export interface RecentOrder {
    id: string;
    order_number: string;
    total_amount: number;
    status: string;
    created_at: string;
    customer_name?: string;
}

export interface TopProduct {
    id: string;
    name: string;
    category: string;
    stock: number;
    price: number;
}

export interface DashboardData {
    stats: DashboardStats;
    recentOrders: RecentOrder[];
    topProducts: TopProduct[];
    categoryData: { name: string; value: number }[];
    revenueData: { date: string; revenue: number; orders: number }[];
}

export const useAdminDashboardStats = () => {
    return useQuery({
        queryKey: ["admin-dashboard-stats"],
        queryFn: async (): Promise<DashboardData> => {
            const { data, error } = await supabase.functions.invoke('get-dashboard-stats', {
                method: 'GET'
            });

            if (error) {
                console.error("Dashboard stats edge function error:", error);
                throw error;
            }

            return data as DashboardData;
        },
        staleTime: 1000 * 60 * 5, // 5 minutes cache
    });
};
