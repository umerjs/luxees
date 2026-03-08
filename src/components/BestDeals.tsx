import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "./DbProductCard";
import { Skeleton } from "./ui/skeleton";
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

      // Sort by discount percentage (biggest discount first)
      return (data || [])
        .filter((p) => p.sale_price && p.sale_price < p.price)
        .sort((a, b) => {
          const discA = 1 - (a.sale_price! / a.price);
          const discB = 1 - (b.sale_price! / b.price);
          return discB - discA;
        });
    },
    staleTime: 15 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <section className="py-12 md:py-16 bg-gradient-to-b from-rose-50/50 to-background dark:from-rose-950/10">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-3 mb-8">
            <Flame className="h-5 w-5 text-rose-500" />
            <h2 className="text-2xl md:text-3xl font-bold">Best Deals</h2>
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
    <section className="py-12 md:py-16 bg-gradient-to-b from-rose-50/50 to-background dark:from-rose-950/10">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-3 mb-8">
          <Flame className="h-5 w-5 text-rose-500" />
          <h2 className="text-2xl md:text-3xl font-bold">Best Deals</h2>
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
