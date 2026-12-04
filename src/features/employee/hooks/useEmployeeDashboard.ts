import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { useMemo } from "react";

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
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();

      const todayISOEnd = new Date(today.getTime() + 86400000).toISOString();

      const [
        ordersCountRes,
        pendingOrdersRes,
        lowStockRes,
        recentOrdersRes,
        topProductsRes,
        todayRevenueRes,
      ] = await Promise.all([
        supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .not("status", "in", '("cancelled","refunded")'),
        supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("products")
          .select("id, name, stock, category")
          .lte("stock", 10)
          .limit(5),
        supabase
          .from("orders")
          .select("id, order_number, total_amount, status, created_at, user_id")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("products")
          .select("id, name, stock, price, category")
          .order("stock", { ascending: true })
          .limit(5),
        supabase
          .from("orders")
          .select("total_amount")
          .gte("created_at", todayISO)
          .lt("created_at", todayISOEnd)
          .not("status", "in", '("cancelled","refunded")')
          .limit(1000),
      ]);

      const totalOrders = ordersCountRes.count || 0;

      // Fetch all valid orders' revenue for correct avgOrderValue
      const { data: allRevenueData } = await supabase
        .from("orders")
        .select("total_amount")
        .not("status", "in", '("cancelled","refunded")');

      const totalRevenue = (allRevenueData || []).reduce(
        (sum, o) => sum + (Number(o.total_amount) || 0),
        0,
      );

      const validTodayOrders = todayRevenueRes.data || [];
      const todayOrdersCount = validTodayOrders.length;

      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      let recentOrders: RecentOrder[] = [];
      if (recentOrdersRes.data && recentOrdersRes.data.length > 0) {
        const userIds = [
          ...new Set(recentOrdersRes.data.map((o) => o.user_id)),
        ];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", userIds);

        recentOrders = recentOrdersRes.data.map((order) => ({
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          total_amount: order.total_amount,
          created_at: order.created_at,
          customer_name:
            profiles?.find((p) => p.id === order.user_id)?.full_name || "Guest",
        }));
      }

      return {
        todayOrdersCount,
        pendingOrdersCount: pendingOrdersRes.count || 0,
        lowStockProducts: (lowStockRes.data || []) as LowStockProduct[],
        recentOrders,
        totalRevenue,
        totalOrders,
        avgOrderValue,
      };
    },
    staleTime: 30_000,
  });

  const getGreeting = useMemo(() => {
    return () => {
      const hour = new Date().getHours();
      if (hour < 12) return "Good Morning";
      if (hour < 18) return "Good Afternoon";
      return "Good Evening";
    };
  }, []);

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
