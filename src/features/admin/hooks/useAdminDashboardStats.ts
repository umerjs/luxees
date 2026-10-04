import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";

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

export interface LowStockProduct {
    id: string;
    name: string;
    category: string;
    stock: number;
    price: number;
}

export interface DashboardData {
    stats: DashboardStats;
    recentOrders: RecentOrder[];
    lowStockProducts: LowStockProduct[];
    categoryData: { name: string; value: number }[];
    revenueData: { date: string; revenue: number; orders: number }[];
}

export const useAdminDashboardStats = () => {
    return useQuery({
        queryKey: ["admin-dashboard-stats"],
        queryFn: async (): Promise<DashboardData> => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayISO = today.toISOString();

            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

            const [
                ordersCountRes,
                totalProductsRes,
                totalUsersRes,
                lowStockRes,
                pendingOrdersRes,
                recentOrdersRes,
                topProductsRes,
                categoryProductsRes,
                newCustomersRes,
                allRevenueRes,
                recentRevenueRes,
            ] = await Promise.all([
                supabase.from("orders").select("*", { count: "exact", head: true }).not("status", "in", '("cancelled","refunded")'),
                supabase.from("products").select("*", { count: "exact", head: true }),
                supabase.from("profiles").select("*", { count: "exact", head: true }),
                supabase.from("products").select("*", { count: "exact", head: true }).lte("stock", 10),
                supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
                supabase.from("orders").select("id, order_number, total_amount, status, created_at, user_id").order("created_at", { ascending: false }).limit(5),
                supabase.from("products").select("id, name, stock, price, category").order("stock", { ascending: true }).limit(5),
                supabase.from("products").select("category"),
                supabase.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", todayISO),
                supabase.from("orders").select("total_amount").not("status", "in", '("cancelled","refunded")'),
                supabase.from("orders").select("total_amount, created_at, status").gte("created_at", sevenDaysAgo.toISOString()).not("status", "in", '("cancelled","refunded")').limit(1000),
            ]);

            const errors: string[] = [];
            if (ordersCountRes.error) errors.push(`orders_count: ${ordersCountRes.error.message}`);
            if (totalProductsRes.error) errors.push(`products: ${totalProductsRes.error.message}`);
            if (totalUsersRes.error) errors.push(`users: ${totalUsersRes.error.message}`);
            if (lowStockRes.error) errors.push(`low_stock: ${lowStockRes.error.message}`);
            if (pendingOrdersRes.error) errors.push(`pending_orders: ${pendingOrdersRes.error.message}`);
            if (recentOrdersRes.error) errors.push(`recent_orders: ${recentOrdersRes.error.message}`);
            if (topProductsRes.error) errors.push(`top_products: ${topProductsRes.error.message}`);
            if (categoryProductsRes.error) errors.push(`categories: ${categoryProductsRes.error.message}`);
            if (newCustomersRes.error) errors.push(`new_customers: ${newCustomersRes.error.message}`);
            if (allRevenueRes.error) errors.push(`all_revenue: ${allRevenueRes.error.message}`);
            if (recentRevenueRes.error) errors.push(`revenue: ${recentRevenueRes.error.message}`);
            if (errors.length > 0) throw new Error("Dashboard query errors: " + errors.join("; "));

            const totalOrders = ordersCountRes.count || 0;
            const totalRevenue = (allRevenueRes.data || []).reduce(
                (sum, o) => sum + (Number(o.total_amount) || 0),
                0,
            );

            const validRecentOrders = recentRevenueRes.data || [];
            let todayRevenue = 0;
            let todayOrdersCount = 0;

            validRecentOrders.forEach(o => {
                const amount = Number(o.total_amount || 0);
                if (new Date(o.created_at) >= today) {
                    todayRevenue += amount;
                    todayOrdersCount++;
                }
            });

            const avgOrderValue = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;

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

            const categoryCounts = (categoryProductsRes.data || []).reduce((acc: Record<string, number>, p: any) => {
                const catName = p.category || "Uncategorized";
                acc[catName] = (acc[catName] || 0) + 1;
                return acc;
            }, {});

            const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));

            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const revenueData: Array<{ date: string; revenue: number; orders: number }> = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                const nextDate = new Date(date);
                nextDate.setDate(nextDate.getDate() + 1);

                const dayOrders = (recentRevenueRes.data || []).filter(o => {
                    if (o.status === "cancelled" || o.status === "refunded") return false;
                    const orderDate = new Date(o.created_at);
                    return orderDate >= date && orderDate < nextDate;
                });

                revenueData.push({
                    date: `${monthNames[date.getMonth()]} ${String(date.getDate()).padStart(2, '0')}`,
                    revenue: dayOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0),
                    orders: dayOrders.length,
                });
            }

            return {
                stats: {
                    totalProducts: totalProductsRes.count || 0,
                    totalOrders,
                    totalUsers: totalUsersRes.count || 0,
                    revenue: totalRevenue,
                    pendingOrders: pendingOrdersRes.count || 0,
                    lowStockProducts: lowStockRes.count || 0,
                    todayOrders: todayOrdersCount,
                    todayRevenue,
                    newCustomers: newCustomersRes.count || 0,
                    avgOrderValue,
                },
                recentOrders,
                lowStockProducts: (topProductsRes.data || []) as LowStockProduct[],
                categoryData,
                revenueData,
            };
        },
        staleTime: 1000 * 60 * 5,
    });
};
