import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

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
    user_id?: string;
}

export interface TopProduct {
    id: string;
    name: string;
    category: string;
    stock: number;
    price: number;
}

export const useAdminDashboardStats = () => {
    return useQuery({
        queryKey: ["admin-dashboard-stats"],
        queryFn: async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Parallel queries
            const [
                productsRes,
                ordersRes,
                profilesRes,
                lowStockRes,
                pendingOrdersRes,
                recentOrdersRes,
                topProductsRes,
                categoryProductsRes,
            ] = await Promise.all([
                supabase.from("products").select("*", { count: "exact", head: true }),
                supabase.from("orders").select("total_amount, created_at, status"),
                supabase.from("profiles").select("*", { count: "exact", head: true }),
                supabase.from("products").select("*", { count: "exact", head: true }).lte("stock", 10),
                supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
                supabase.from("orders").select("id, order_number, total_amount, status, created_at, user_id").order("created_at", { ascending: false }).limit(5),
                supabase.from("products").select("id, name, stock, price, categories(name)").order("stock", { ascending: true }).limit(5),
                supabase.from("products").select("categories(name)"),
            ]);

            const allOrders = ordersRes.data || [];
            const revenue = allOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);
            const todayOrders = allOrders.filter(o => new Date(o.created_at) >= today);
            const todayRevenue = todayOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);

            const { count: newCustomersCount } = await supabase
                .from("profiles")
                .select("*", { count: "exact", head: true })
                .gte("created_at", today.toISOString());

            const avgOrderValue = allOrders.length > 0 ? revenue / allOrders.length : 0;

            const stats: DashboardStats = {
                totalProducts: productsRes.count || 0,
                totalOrders: allOrders.length,
                totalUsers: profilesRes.count || 0,
                revenue,
                pendingOrders: pendingOrdersRes.count || 0,
                lowStockProducts: lowStockRes.count || 0,
                todayOrders: todayOrders.length,
                todayRevenue,
                newCustomers: newCustomersCount || 0,
                avgOrderValue,
            };

            // Customer names for recent orders
            let recentOrders: RecentOrder[] = [];
            if (recentOrdersRes.data && recentOrdersRes.data.length > 0) {
                const userIds = [...new Set(recentOrdersRes.data.map(o => o.user_id))];
                const { data: profiles } = await supabase
                    .from("profiles")
                    .select("id, full_name")
                    .in("id", userIds);

                recentOrders = recentOrdersRes.data.map(order => ({
                    id: order.id,
                    order_number: order.order_number,
                    total_amount: order.total_amount,
                    status: order.status,
                    created_at: order.created_at,
                    customer_name: profiles?.find(p => p.id === order.user_id)?.full_name || "Guest"
                }));
            }

            const topProducts: TopProduct[] = (topProductsRes.data || []).map((p: any) => ({
                id: p.id,
                name: p.name,
                category: p.categories?.name || "Uncategorized",
                stock: p.stock,
                price: p.price
            }));

            // Category distribution
            const categoryCounts = (categoryProductsRes.data || []).reduce((acc: any, p: any) => {
                const catName = p.categories?.name || "Uncategorized";
                acc[catName] = (acc[catName] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            const categoryData = Object.entries(categoryCounts).map(([name, value]: [string, any]) => ({ name, value }));

            // Revenue chart data (last 7 days)
            const revenueData = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                date.setHours(0, 0, 0, 0);
                const nextDate = new Date(date);
                nextDate.setDate(nextDate.getDate() + 1);

                const dayOrders = allOrders.filter(o => {
                    const orderDate = new Date(o.created_at);
                    return orderDate >= date && orderDate < nextDate;
                });

                revenueData.push({
                    date: format(date, "MMM dd"),
                    revenue: dayOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0),
                    orders: dayOrders.length,
                });
            }

            return {
                stats,
                recentOrders,
                topProducts,
                categoryData,
                revenueData,
            };
        },
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
};
