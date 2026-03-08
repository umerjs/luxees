import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "./DbProductCard";
import { Skeleton } from "./ui/skeleton";
import { SectionHeader } from "./SectionHeader";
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
      if (trendingIds.length > 0) {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .in("id", trendingIds)
          .gt("stock", 0);

        if (!error && data && data.length >= 3) {
          const sorted = trendingIds
            .map((id) => data.find((p) => p.id === id))
            .filter(Boolean);
          return sorted as typeof data;
        }
      }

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
      <section className="py-10 md:py-14">
        <div className="container mx-auto px-4">
          <SectionHeader
            icon={TrendingUp}
            iconClassName="text-amber-500"
            title="Trending Now"
            subtitle="Most popular picks this week"
            viewAllLink="/products?sort=popular"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-5">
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
    <section className="py-10 md:py-14">
      <div className="container mx-auto px-4">
        <SectionHeader
          icon={TrendingUp}
          iconClassName="text-amber-500"
          title="Trending Now"
          subtitle="Most popular picks this week"
          viewAllLink="/products?sort=popular"
        />

        <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-visible sm:pb-0 sm:gap-5">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[44vw] sm:w-auto snap-start"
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
