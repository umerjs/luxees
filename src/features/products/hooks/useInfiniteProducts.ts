import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";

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

      // ── Size filter: fetch matching product IDs via a separate query ──
      // PostgREST does not support raw SQL subqueries; we resolve IDs first.
      let sizeProductIds: string[] | null = null;
      if (selectedSizes.length > 0) {
        const { data: variantData, error: variantError } = await supabase
          .from("product_variants")
          .select("product_id")
          .in("size", selectedSizes)
          .limit(5000);

        if (variantError) throw variantError;

        if (!variantData || variantData.length === 0) {
          // No products match the selected sizes — return empty page
          return { products: [], totalCount: 0, nextPage: undefined };
        }

        sizeProductIds = [
          ...new Set(variantData.map((v) => v.product_id).filter(Boolean)),
        ] as string[];
      }

      // ── Rating filter: fetch matching product IDs via RPC or separate query ──
      let ratingProductIds: string[] | null = null;
      if (selectedRatings.length > 0) {
        const minRating = Math.min(...selectedRatings);
        // Fetch all reviews with sufficient rating and aggregate client-side
        const { data: reviewData, error: reviewError } = await supabase
          .from("reviews")
          .select("product_id, rating")
          .gte("rating", minRating)
          .limit(5000);

        if (reviewError) throw reviewError;

        if (!reviewData || reviewData.length === 0) {
          return { products: [], totalCount: 0, nextPage: undefined };
        }

        // Group by product_id and compute average rating
        const ratingMap = new Map<string, { sum: number; count: number }>();
        for (const r of reviewData) {
          if (!r.product_id) continue;
          const entry = ratingMap.get(r.product_id) ?? { sum: 0, count: 0 };
          entry.sum += r.rating ?? 0;
          entry.count += 1;
          ratingMap.set(r.product_id, entry);
        }

        ratingProductIds = [...ratingMap.entries()]
          .filter(([, { sum, count }]) => sum / count >= minRating)
          .map(([id]) => id);

        if (ratingProductIds.length === 0) {
          return { products: [], totalCount: 0, nextPage: undefined };
        }
      }

      // ── Intersect size and rating ID sets if both are active ──
      let productIdFilter: string[] | null = null;
      if (sizeProductIds && ratingProductIds) {
        const ratingSet = new Set(ratingProductIds);
        productIdFilter = sizeProductIds.filter((id) => ratingSet.has(id));
        if (productIdFilter.length === 0) {
          return { products: [], totalCount: 0, nextPage: undefined };
        }
      } else if (sizeProductIds) {
        productIdFilter = sizeProductIds;
      } else if (ratingProductIds) {
        productIdFilter = ratingProductIds;
      }

      // ── Build main products query ──
      let query = supabase
        .from("products")
        .select("*", { count: "exact" });

      // Category filter: ilike with trailing wildcard handles "Men" → "Mens" etc.
      if (activeCategories.length > 0) {
        const categoryConditions = activeCategories
          .map((c) => `category.ilike.${c.replace(/[,()]/g, " ")}%`)
          .join(",");
        query = query.or(categoryConditions);
      }

      // Search filter: OR across name, category, description
      if (searchQuery) {
        const safe = searchQuery.replace(/[,()]/g, " ");
        query = query.or(
          [
            `name.ilike.%${safe}%`,
            `category.ilike.%${safe}%`,
            `description.ilike.%${safe}%`,
          ].join(","),
        );
      }

      // Price range — only apply when the slider has actually been moved
      if (priceRange && (priceRange[0] > 0 || priceRange[1] < 50000)) {
        query = query.gte("price", priceRange[0]).lte("price", priceRange[1]);
      }

      // Availability
      if (availabilityFilter === "in-stock") {
        query = query.gt("stock", 0);
      } else if (availabilityFilter === "out-of-stock") {
        query = query.eq("stock", 0);
      }

      // Size / rating ID filter (resolved above)
      if (productIdFilter) {
        query = query.in("id", productIdFilter);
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
        .ilike("category", `${category}%`)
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
