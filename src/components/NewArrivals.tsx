import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "./DbProductCard";
import { Skeleton } from "./ui/skeleton";
import { SectionHeader } from "./SectionHeader";
import { Sparkles } from "lucide-react";

interface NewArrivalsProps {
  limit?: number;
}

export const NewArrivals = ({ limit = 6 }: NewArrivalsProps) => {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ["new-arrivals-section", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_new_arrival", true)
        .gt("stock", 0)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    },
    staleTime: 15 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <section className="py-10 md:py-14">
        <div className="container mx-auto px-4">
          <SectionHeader
            icon={Sparkles}
            iconClassName="text-violet-500"
            title="New Arrivals"
            subtitle="Fresh drops just for you"
            viewAllLink="/new-arrivals"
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
          icon={Sparkles}
          iconClassName="text-violet-500"
          title="New Arrivals"
          subtitle="Fresh drops just for you"
          viewAllLink="/new-arrivals"
        />

        <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-visible sm:pb-0 sm:gap-5">
          {products.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-[44vw] sm:w-auto snap-start">
              <DbProductCard
                id={product.id}
                name={product.name}
                price={Number(product.sale_price ?? product.price)}
                originalPrice={product.sale_price ? Number(product.price) : undefined}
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
