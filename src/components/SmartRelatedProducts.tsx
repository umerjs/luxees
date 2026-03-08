import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "./DbProductCard";
import { Skeleton } from "./ui/skeleton";
import { SectionHeader } from "./SectionHeader";
import {
  rankProducts,
  getRecentlyViewedCategories,
  getTrendingProductIds,
} from "@/lib/recommendationEngine";

interface SmartRelatedProductsProps {
  currentProductId: string;
  category: string;
  price: number;
  limit?: number;
}

export const SmartRelatedProducts = ({
  currentProductId,
  category,
  price,
  limit = 6,
}: SmartRelatedProductsProps) => {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["smart-related", currentProductId, category],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .neq("id", currentProductId)
        .gt("stock", 0)
        .limit(50);

      if (error) throw error;
      if (!data) return [];

      const recentCategories = getRecentlyViewedCategories();
      const trendingIds = getTrendingProductIds();

      return rankProducts(
        data.map((p) => ({ ...p, price: Number(p.price) })),
        {
          currentProduct: {
            id: currentProductId,
            name: "",
            price,
            category,
            stock: 1,
          },
          recentCategories,
          trendingIds,
        },
        limit,
      );
    },
    staleTime: 10 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <section className="py-10 md:py-14 border-t border-border/50">
        <div className="container mx-auto px-4">
          <SectionHeader
            title="You May Also Like"
            subtitle="Handpicked based on style, price & your browsing"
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
    <section className="py-10 md:py-14 border-t border-border/50">
      <div className="container mx-auto px-4">
        <SectionHeader
          title="You May Also Like"
          subtitle="Handpicked based on style, price & your browsing"
          viewAllLink="/products"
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
