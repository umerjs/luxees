import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface RecentOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  created_at: string;
  customer_name?: string;
}

interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
  category: string;
}

interface DashboardData {
  todayOrdersCount: number;
  pendingOrdersCount: number;
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrder[];
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
}

export const useEmployeeDashboard = () => {
  const query = useQuery({
    queryKey: ["employee", "dashboard"],
    queryFn: async (): Promise<DashboardData> => {
      const { data, error: fnError } = await supabase.functions.invoke("get-dashboard-stats");

      if (fnError) throw fnError;

      const serverStats = data?.stats ?? {};
      const topProducts: LowStockProduct[] = (data?.topProducts ?? [])
        .filter((p: any) => p.stock <= 10)
        .map((p: any) => ({
          id: p.id,
          name: p.name,
          stock: p.stock,
          category: p.category ?? "Uncategorized",
        }));

      return {
        todayOrdersCount: serverStats.todayOrders ?? 0,
        pendingOrdersCount: serverStats.pendingOrders ?? 0,
        lowStockProducts: topProducts,
        recentOrders: data?.recentOrders ?? [],
        totalRevenue: serverStats.revenue ?? 0,
        totalOrders: serverStats.totalOrders ?? 0,
        avgOrderValue: serverStats.avgOrderValue ?? 0,
      };
    },
    staleTime: 30_000,
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  return {
    todayOrdersCount: query.data?.todayOrdersCount ?? 0,
    pendingOrdersCount: query.data?.pendingOrdersCount ?? 0,
    lowStockProducts: query.data?.lowStockProducts ?? [],
    recentOrders: query.data?.recentOrders ?? [],
    totalRevenue: query.data?.totalRevenue ?? 0,
    totalOrders: query.data?.totalOrders ?? 0,
    avgOrderValue: query.data?.avgOrderValue ?? 0,
    loading: query.isLoading,
    error: query.error,
    refresh: () => query.refetch(),
    getGreeting,
  };
};
