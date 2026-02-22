import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ProductFiltersState {
    searchQuery?: string;
    categories?: string[];
    priceRange: [number, number];
    sortBy?: string;
    availabilityFilter?: string;
    selectedRatings?: number[];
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
}

export const useProducts = (filters: ProductFiltersState, page: number, pageSize: number) => {
    return useQuery({
        queryKey: ["products", filters, page, pageSize],
        queryFn: async () => {
            let query = supabase.from("products").select("*", { count: "exact" });

            if (filters.searchQuery) {
                query = query.or(
                    `name.ilike.%${filters.searchQuery}%,category.ilike.%${filters.searchQuery}%`
                );
            }

            if (filters.categories && filters.categories.length > 0) {
                const activeCategories = filters.categories.filter(c => c !== "All");
                if (activeCategories.length > 0) {
                    // Try to match category by name or slug, case-insensitive
                    // For multiple categories, we need a more robust OR filter
                    const orConditions = activeCategories.map(cat => 
                        `category.ilike.${cat}`
                    ).join(',');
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
                products: (data || []).map((p: any) => ({
                    ...p,
                    price: Number(p.price),
                })) as Product[],
                totalCount: count || 0,
            };
        },
        staleTime: 5 * 60 * 1000,
    });
};
