import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import type { Database } from "@/shared/lib/supabase/types";

export interface ProductFiltersState {
  searchQuery?: string;
  categories?: string[];
  priceRange: [number, number];
  sortBy?: string;
  availabilityFilter?: string;
  selectedRatings?: number[];
  selectedSizes?: string[];
}

export interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  category: string;
  stock: number;
  created_at?: string;
  rating?: number;
  sizes?: string[];
}

export const useProducts = (
  filters: ProductFiltersState,
  page: number,
  pageSize: number,
) => {
  return useQuery({
    queryKey: ["products", filters, page, pageSize],
    queryFn: async () => {
      let query = supabase.from("products").select("*", { count: "exact" });

      if (filters.searchQuery) {
        const sanitized = filters.searchQuery.replace(/[%_]/g, "\\$&");
        query = query.or(
          `name.ilike.%${sanitized}%,category.ilike.%${sanitized}%`,
        );
      }

      if (filters.categories && filters.categories.length > 0) {
        const activeCategories = filters.categories.filter((c) => c !== "All");
        if (activeCategories.length > 0) {
          const orConditions = activeCategories
            .map((cat) => `category.ilike.${cat}`)
            .join(",");
          query = query.or(orConditions);
        }
      }

      if (filters.availabilityFilter === "in-stock") {
        query = query.gt("stock", 0);
      } else if (filters.availabilityFilter === "out-of-stock") {
        query = query.eq("stock", 0);
      }

      if (filters.selectedRatings && filters.selectedRatings.length > 0) {
        const minRating = Math.min(...filters.selectedRatings);
        query = query.gte("rating", minRating);
      }

      // Size filter - filter products that contain any of the selected sizes
      if (filters.selectedSizes && filters.selectedSizes.length > 0) {
        query = query.overlaps("sizes", filters.selectedSizes);
      }

      query = query
        .gte("price", filters.priceRange[0])
        .lte("price", filters.priceRange[1]);

      // Sorting
      switch (filters.sortBy) {
        case "price-low":
          query = query.order("price", { ascending: true });
          break;
        case "price-high":
          query = query.order("price", { ascending: false });
          break;
        case "newest":
          query = query.order("created_at", { ascending: false });
          break;
        default:
          query = query.order("created_at", { ascending: false });
          break;
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data, error, count } = await query.range(from, to);

      if (error) throw error;

      return {
        products: (data || []).map(
          (p: Database["public"]["Tables"]["products"]["Row"]) => ({
            ...p,
            price: Number(p.price),
          }),
        ) as Product[],
        totalCount: count || 0,
      };
    },
    staleTime: 5 * 60 * 1000,
  });
};
