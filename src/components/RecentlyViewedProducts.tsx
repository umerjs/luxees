import { useMemo } from "react";
import { getRecentlyViewedProducts } from "@/lib/recommendationEngine";
import { DbProductCard } from "./DbProductCard";
import { SectionHeader } from "./SectionHeader";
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
    <section className="py-10 md:py-14">
      <div className="container mx-auto px-4">
        <SectionHeader
          icon={Clock}
          iconClassName="text-muted-foreground"
          title="Recently Viewed"
          subtitle="Pick up where you left off"
          viewAllLink="/products"
          viewAllLabel="Browse More"
        />

        <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-3 md:grid-cols-4 sm:overflow-visible sm:pb-0 sm:gap-5">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[44vw] sm:w-auto snap-start"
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
