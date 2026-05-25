import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface AdminUser {
  id: string;
  email?: string;
  full_name?: string;
  phone?: string;
  created_at: string;
  auth_gate?: string;
  last_email_verified_at?: string;
  last_2fa_verified_at?: string;
  avatar_url?: string;
}

export interface AdminUsersResult {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function useAdminUsers(
  page = 1,
  pageSize = 20,
  filters: {
    search?: string;
  } = {}
) {
  return useQuery({
    queryKey: ["admin", "users", { page, pageSize, ...filters }],
    queryFn: async () => {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from("profiles")
        .select("*", { count: "exact" })
        .range(from, to)
        .order("created_at", { ascending: false });

      if (filters.search) {
        query = query.or(
          `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`
        );
      }

      const { data, error, count } = await query;
      if (error) throw error;

      return {
        items: (data ?? []) as AdminUser[],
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
