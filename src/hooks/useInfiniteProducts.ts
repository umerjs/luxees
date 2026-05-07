import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface UseInfiniteProductsOptions {
  categories?: string[];
  sortBy?: string;
  searchQuery?: string;
  priceRange?: [number, number];
  availabilityFilter?: string;
  selectedRatings?: number[];
  selectedSizes?: string[];
  pageSize?: number;
}

export const useInfiniteProducts = (options: UseInfiniteProductsOptions) => {
  const {
    categories = [],
    sortBy = "featured",
    searchQuery = "",
    priceRange,
    availabilityFilter,
    selectedRatings = [],
    selectedSizes = [],
    pageSize = 12,
  } = options;

  return useInfiniteQuery({
    queryKey: [
      "infinite-products",
      categories,
      sortBy,
      searchQuery,
      priceRange,
      availabilityFilter,
      selectedRatings,
      selectedSizes,
    ],
    queryFn: async ({ pageParam = 0 }) => {
      let query = supabase
        .from("products")
        .select("*", { count: "exact" });

      // Category filter (case-insensitive)
      const activeCategories = categories.filter((c) => c && c !== "All");
      if (activeCategories.length > 0) {
        const orConditions = activeCategories
          .map((cat) => `category.ilike.${cat}`)
          .join(",");
        query = query.or(orConditions);
      }

      // Search
      if (searchQuery) {
        const safe = searchQuery.replace(/[,()]/g, " ");
        query = query.or(
          `name.ilike.%${safe}%,category.ilike.%${safe}%,description.ilike.%${safe}%`,
        );
      }

      // Price range
      if (priceRange && (priceRange[0] > 0 || priceRange[1] < 100000)) {
        query = query.gte("price", priceRange[0]).lte("price", priceRange[1]);
      }

      // Availability
      if (availabilityFilter === "in-stock") {
        query = query.gt("stock", 0);
      } else if (availabilityFilter === "out-of-stock") {
        query = query.eq("stock", 0);
      }

      // Ratings (min selected)
      if (selectedRatings.length > 0) {
        query = query.gte("rating", Math.min(...selectedRatings));
      }

      // Sizes (overlap with array column)
      if (selectedSizes.length > 0) {
        query = query.overlaps("sizes", selectedSizes);
      }

      // Sort
      switch (sortBy) {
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
          query = query
            .order("is_featured", { ascending: false, nullsFirst: false })
            .order("created_at", { ascending: false });
      }

      // Pagination
      const from = pageParam * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      return {
        products: (data || []).map((p) => ({
          ...p,
          price: Number(p.price),
        })),
        totalCount: count || 0,
        nextPage: data && data.length === pageSize ? pageParam + 1 : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 0,
    staleTime: 5 * 60 * 1000,
  });
};
