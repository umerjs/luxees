import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Raw } from "@supabase/postgrest-js";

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
      const from = pageParam * pageSize;
      const to = from + pageSize - 1;

      const activeCategories = categories.filter((c) => c && c !== "All");

      let query = supabase
        .from("products")
        .select("*", { count: "exact" });

      // Category filter: use IN for exact match
      if (activeCategories.length > 0) {
        query = query.in("category", activeCategories);
      }

      // Search filter: OR across name, category, description
      if (searchQuery) {
        const safe = searchQuery.replace(/[,()]/g, " ");
        const searchConditions = [
          `name.ilike.%${safe}%`,
          `category.ilike.%${safe}%`,
          `description.ilike.%${safe}%`,
        ];
        query = query.or(searchConditions.join(","));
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

      // Size filter
      if (selectedSizes.length > 0) {
        const sizeList = selectedSizes.map((s) => `'${s}'`).join(", ");
        const sizeSubquery = `(SELECT product_id FROM product_variants WHERE size IN (${sizeList}))`;
        query = query.filter("id", "in", new Raw(sizeSubquery));
      }

      // Rating filter
      if (selectedRatings.length > 0) {
        const minRating = Math.min(...selectedRatings);
        const ratingSubquery = `(SELECT product_id FROM reviews GROUP BY product_id HAVING AVG(rating) >= ${minRating})`;
        query = query.filter("id", "in", new Raw(ratingSubquery));
      }

      // Sorting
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

export const useInfiniteProductsForCategory = (category: string) => {
  return useInfiniteQuery({
    queryKey: ["infinite-products-category", category],
    queryFn: async ({ pageParam = 0 }) => {
      const pageSize = 12;
      const from = pageParam * pageSize;
      const to = from + pageSize - 1;

      const { data, error, count } = await supabase
        .from("products")
        .select("*", { count: "exact" })
        .ilike("category", category)
        .range(from, to);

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
