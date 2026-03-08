import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "./DbProductCard";
import { Skeleton } from "./ui/skeleton";
import { TrendingUp } from "lucide-react";
import { getTrendingProductIds } from "@/lib/recommendationEngine";

interface TrendingProductsProps {
  limit?: number;
}

export const TrendingProducts = ({ limit = 6 }: TrendingProductsProps) => {
  const trendingIds = getTrendingProductIds(limit);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["trending-products", trendingIds],
    queryFn: async () => {
      // If we have locally-tracked trending IDs, fetch those
      if (trendingIds.length > 0) {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .in("id", trendingIds)
          .gt("stock", 0);

        if (!error && data && data.length >= 3) {
          // Preserve trending order
          const sorted = trendingIds
            .map((id) => data.find((p) => p.id === id))
            .filter(Boolean);
          return sorted as typeof data;
        }
      }

      // Fallback: featured products as proxy for trending
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_featured", true)
        .gt("stock", 0)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-3 mb-8">
            <TrendingUp className="h-5 w-5 text-amber-500" />
            <h2 className="text-2xl md:text-3xl font-bold">Trending Now</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
            {Array.from({ length: limit }).map((_, i) => (
              <Skeleton key={i} className="aspect-[3/4] rounded-xl" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-3 mb-8">
          <TrendingUp className="h-5 w-5 text-amber-500" />
          <h2 className="text-2xl md:text-3xl font-bold">Trending Now</h2>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide md:grid md:grid-cols-3 lg:grid-cols-6 md:overflow-visible md:pb-0">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[60vw] sm:w-[45vw] md:w-auto snap-start"
            >
              <DbProductCard
                id={product.id}
                name={product.name}
                price={Number(product.price)}
                imageUrl={product.image_url}
                category={product.category}
                stock={product.stock}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
