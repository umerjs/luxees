import { useQuery } from "@tanstack/react-query";
import { supabaseExtended as supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";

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
  } = {},
) {
  return useQuery({
    queryKey: ["admin", "users", { page, pageSize, ...filters }],
    queryFn: async () => {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let userIds: string[] | null = null;

      if (filters.search) {
        try {
          const { data: searchResult, error: searchError } = await supabase.rpc(
            "search_users_by_email",
            { search_term: filters.search },
          );
          if (searchError) throw searchError;
          userIds = ((searchResult || []) as { id: string }[]).map((r) => r.id);
        } catch (err) {
          logger.warn(
            "search_users_by_email RPC failed, falling back to profile search",
            err,
          );
          userIds = null;
        }
        if (userIds && userIds.length === 0) {
          return {
            items: [] as AdminUser[],
            total: 0,
            page,
            pageSize,
            totalPages: 0,
          };
        }
      }

      let query = supabase
        .from("profiles")
        .select("*", { count: "exact" })
        .range(from, to)
        .order("created_at", { ascending: false });

      if (userIds) {
        query = query.in("id", userIds);
      } else if (filters.search) {
        query = query.or(
          `full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`,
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
