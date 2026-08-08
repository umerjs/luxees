import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import type { Database } from "@/shared/lib/supabase/types";
import { sanitizeSearch } from "@/features/admin/lib/orderFilters";

export type AdminOrder = Database["public"]["Views"]["admin_order_list"]["Row"];

export const ORDERS_PER_PAGE = 50;

export interface AdminOrdersFilters {
  status: string;
  search: string;
  date: { from: string; toExclusive: string } | null;
}

export interface AdminOrdersResult {
  orders: AdminOrder[];
  totalCount: number;
}

/**
 * Builds the PostgREST `or` filter for the search term against order number,
 * customer name and email. The value is double-quoted (PostgREST or() grammar)
 * so commas / parentheses in user input are treated literally, and % _ \ are
 * escaped so they cannot be abused as ilike wildcards.
 */
function buildSearchFilter(search: string): string {
  const escaped = sanitizeSearch(search).replace(/"/g, '""');
  const value = `"%${escaped}%"`;
  return [
    `order_number.ilike.${value}`,
    `full_name.ilike.${value}`,
    `email.ilike.${value}`,
  ].join(",");
}

function buildOrdersQuery(filters: AdminOrdersFilters) {
  let query = supabase.from("admin_order_list").select("*", { count: "exact" });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.date) {
    query = query
      .gte("created_at", filters.date.from)
      .lt("created_at", filters.date.toExclusive);
  }

  if (filters.search) {
    query = query.or(buildSearchFilter(filters.search));
  }

  return query;
}

/**
 * Fetches one page of the filtered order set (rows + profile + item count in a
 * single query via the admin_order_list view).
 */
export async function fetchAdminOrdersPage(
  filters: AdminOrdersFilters,
  page: number,
): Promise<AdminOrdersResult> {
  let query = buildOrdersQuery(filters);
  query = query
    .order("created_at", { ascending: false })
    .range((page - 1) * ORDERS_PER_PAGE, page * ORDERS_PER_PAGE - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    orders: (data ?? []) as AdminOrder[],
    totalCount: count ?? 0,
  };
}

/**
 * Fetches the FULL filtered set (no pagination) — used for CSV export.
 */
export async function fetchAllAdminOrders(
  filters: AdminOrdersFilters,
): Promise<AdminOrder[]> {
  let query = buildOrdersQuery(filters);
  query = query.order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []) as AdminOrder[];
}

export function useAdminOrders(filters: AdminOrdersFilters, page: number) {
  return useQuery({
    queryKey: ["admin-orders", filters, page, ORDERS_PER_PAGE],
    queryFn: () => fetchAdminOrdersPage(filters, page),
    staleTime: 10_000,
    placeholderData: (prev) => prev,
  });
}
