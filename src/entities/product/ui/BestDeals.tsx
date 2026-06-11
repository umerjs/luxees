import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { ProductCard } from "./ProductCard";
import { Skeleton } from "@/shared/ui/skeleton";
import { SectionHeader } from "@/features/products/components/SectionHeader";
import { Flame } from "lucide-react";

interface BestDealsProps {
  limit?: number;
}

export const BestDeals = ({ limit = 6 }: BestDealsProps) => {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["best-deals", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .not("sale_price", "is", null)
        .gt("stock", 0)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || [])
        .filter((p) => p.sale_price && p.sale_price < p.price)
        .sort((a, b) => {
          const discA = 1 - a.sale_price! / a.price;
          const discB = 1 - b.sale_price! / b.price;
          return discB - discA;
        });
    },
    staleTime: 15 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <section className="py-10 md:py-14 bg-muted/30">
        <div className="container mx-auto px-4">
          <SectionHeader
            icon={Flame}
            iconClassName="text-amber-500"
            title="Best Deals"
            subtitle="Biggest savings right now"
            viewAllLink="/sale"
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
    <section className="py-10 md:py-14 bg-muted/30">
      <div className="container mx-auto px-4">
        <SectionHeader
          icon={Flame}
          iconClassName="text-amber-500"
          title="Best Deals"
          subtitle="Biggest savings right now"
          viewAllLink="/sale"
        />

        <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-visible sm:pb-0 sm:gap-5">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[44vw] sm:w-auto snap-start"
            >
              <ProductCard
                id={product.id}
                name={product.name}
                price={Number(product.sale_price ?? product.price)}
                originalPrice={Number(product.price)}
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
