import { useEffect, useState } from "react";
import { DbProductCard } from "./DbProductCard";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "./ui/skeleton";
import { SectionHeader } from "./SectionHeader";
import { Sparkles } from "lucide-react";
import { sessionStorage, STORAGE_KEYS } from "@/lib/storage";

interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string;
  category: string;
  stock: number;
}

interface ProductRecommendationsProps {
  currentProductId?: string;
  title?: string;
  limit?: number;
}

export const ProductRecommendations = ({
  currentProductId,
  title = "Recommended for You",
  limit = 6,
}: ProductRecommendationsProps) => {
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [strategy, setStrategy] = useState("");

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        setLoading(true);

        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        const sessionId = sessionStorage.getItem(STORAGE_KEYS.SESSION_ID);

        let recommendationsData = null;
        let recommendationStrategy = "popular";

        try {
          const { data, error } = await supabase.functions.invoke("get-recommendations", {
            body: {
              user_id: user?.id,
              session_id: sessionId,
              product_id: currentProductId,
              limit,
            }
          });

          if (!error && data?.recommendations) {
            recommendationsData = data.recommendations;
            recommendationStrategy = data.strategy;
          }
        } catch {
          // Silent fallback
        }

        if (!recommendationsData || recommendationsData.length === 0) {
          const { data: fallbackData, error: dbError } = await supabase
            .from('products')
            .select('*')
            .eq('is_featured', true)
            .gt('stock', 0)
            .limit(limit);

          if (!dbError && fallbackData) {
            recommendationsData = fallbackData;
            recommendationStrategy = "popular";
          }
        }

        if (recommendationsData) {
          const processedRecs = recommendationsData.map((p: Record<string, unknown>) => ({
            ...p,
            price: Number(p.price),
            stock: typeof p.stock === 'number' ? p.stock : 10,
          }));

          setRecommendations(processedRecs);
          setStrategy(recommendationStrategy);
        }
      } catch {
        // Guard against crashes
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [currentProductId, limit]);

  const subtitle = strategy === "personalized"
    ? "Based on your activity"
    : strategy === "session_based"
    ? "Based on your browsing"
    : strategy === "similar_products"
    ? "Similar items you might love"
    : "Popular picks for you";

  if (loading) {
    return (
      <section className="py-10 md:py-14 bg-muted/20">
        <div className="container mx-auto px-4">
          <SectionHeader
            icon={Sparkles}
            iconClassName="text-amber-500"
            title={title}
            subtitle={subtitle}
            viewAllLink="/products"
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

  if (recommendations.length === 0) return null;

  return (
    <section className="py-10 md:py-14 bg-muted/20">
      <div className="container mx-auto px-4">
        <SectionHeader
          icon={Sparkles}
          iconClassName="text-amber-500"
          title={title}
          subtitle={subtitle}
          viewAllLink="/products"
        />

        <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-visible sm:pb-0 sm:gap-5">
          {recommendations.map((product) => (
            <div
              key={product.id}
              className="flex-shrink-0 w-[44vw] sm:w-auto snap-start"
            >
              <DbProductCard
                id={product.id}
                name={product.name}
                price={product.price}
                imageUrl={product.image_url || undefined}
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
