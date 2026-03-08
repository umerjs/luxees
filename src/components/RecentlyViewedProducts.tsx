import { useMemo } from "react";
import { getRecentlyViewedProducts } from "@/lib/recommendationEngine";
import { DbProductCard } from "./DbProductCard";
import { Clock } from "lucide-react";

interface RecentlyViewedProductsProps {
  excludeProductId?: string;
  limit?: number;
}

export const RecentlyViewedProducts = ({
  excludeProductId,
  limit = 8,
}: RecentlyViewedProductsProps) => {
  const products = useMemo(() => {
    return getRecentlyViewedProducts()
      .filter((p) => p.id !== excludeProductId)
      .slice(0, limit);
  }, [excludeProductId, limit]);

  if (products.length === 0) return null;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-3 mb-8">
          <Clock className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-2xl md:text-3xl font-bold">Recently Viewed</h2>
        </div>

        {/* Horizontal scroll on mobile, grid on desktop */}
        <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide md:grid md:grid-cols-4 lg:grid-cols-4 md:overflow-visible md:pb-0">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[60vw] sm:w-[45vw] md:w-auto snap-start"
            >
              <DbProductCard
                id={product.id}
                name={product.name}
                price={product.price}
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
