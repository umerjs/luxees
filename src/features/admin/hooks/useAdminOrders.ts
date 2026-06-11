import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";

export interface AdminOrder {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  created_at: string;
  user_id: string;
}

export interface AdminOrdersResult {
  items: AdminOrder[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function useAdminOrders(
  page = 1,
  pageSize = 20,
  filters: {
    status?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}
) {
  return useQuery({
    queryKey: ["admin", "orders", page, pageSize, JSON.stringify(filters)],
    queryFn: async () => {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from("orders")
        .select("*", { count: "exact" })
        .range(from, to)
        .order("created_at", { ascending: false });

      if (filters.status && filters.status !== "all") {
        query = query.eq("status", filters.status);
      }
      if (filters.search) {
        query = query.ilike("order_number", `%${filters.search}%`);
      }
      if (filters.dateFrom) {
        query = query.gte("created_at", filters.dateFrom);
      }
      if (filters.dateTo) {
        query = query.lte("created_at", filters.dateTo);
      }

      const { data, error, count } = await query;
      if (error) throw error;

      return {
        items: (data ?? []) as AdminOrder[],
        total: count ?? 0,
        page,
        pageSize,
        totalPages: Math.ceil((count ?? 0) / pageSize),
      };
    },
    staleTime: 10_000,
    placeholderData: (prev) => prev,
  });
}
