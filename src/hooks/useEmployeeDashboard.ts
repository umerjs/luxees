import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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

interface DashboardStats {
  todayOrdersCount: number;
  pendingOrdersCount: number;
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrder[];
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
}

const INITIAL_STATS: DashboardStats = {
  todayOrdersCount: 0,
  pendingOrdersCount: 0,
  lowStockProducts: [],
  recentOrders: [],
  totalRevenue: 0,
  totalOrders: 0,
  avgOrderValue: 0,
};

export const useEmployeeDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [stats, setStats] = useState<DashboardStats>(INITIAL_STATS);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data, error: fnError } = await supabase.functions.invoke("get-dashboard-stats");

      if (fnError) throw fnError;

      // Map edge function response shape to hook interface
      const serverStats = data?.stats ?? {};
      type TopProductRow = { id: string; name: string; stock: number; category?: string | null };
      const topProducts: LowStockProduct[] = ((data?.topProducts ?? []) as TopProductRow[])
        .filter((p) => p.stock <= 10)
        .map((p) => ({
          id: p.id,
          name: p.name,
          stock: p.stock,
          category: p.category ?? "Uncategorized",
        }));

      setStats({
        todayOrdersCount: serverStats.todayOrders ?? 0,
        pendingOrdersCount: serverStats.pendingOrders ?? 0,
        lowStockProducts: topProducts,
        recentOrders: data?.recentOrders ?? [],
        totalRevenue: serverStats.revenue ?? 0,
        totalOrders: serverStats.totalOrders ?? 0,
        avgOrderValue: serverStats.avgOrderValue ?? 0,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(err instanceof Error ? err : new Error(message));
      toast.error("Failed to load dashboard: " + message);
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
