import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "./DbProductCard";
import { Skeleton } from "./ui/skeleton";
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
      // Fetch a pool of candidates from the same + adjacent categories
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
      <section className="py-12 md:py-16 border-t">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold mb-8">
            You May Also Like
          </h2>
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
    <section className="py-12 md:py-16 border-t">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold mb-2">
          You May Also Like
        </h2>
        <p className="text-muted-foreground mb-8">
          Handpicked based on style, price &amp; your browsing
        </p>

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
