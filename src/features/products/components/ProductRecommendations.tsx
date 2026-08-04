import { useMemo, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { ProductCard } from "@/entities/product/ui/ProductCard";
import { Skeleton } from "@/shared/ui/skeleton";
import { SectionHeader } from "./SectionHeader";
import { Button } from "@/shared/ui/button";
import {
  ShoppingCart,
  Plus,
  Check,
  TrendingUp,
  Sparkles,
  Clock,
} from "lucide-react";
import { formatCurrency } from "@/shared/lib/utils";
import { useCart } from "@/app/providers/CartContext";
import { toast } from "sonner";
import {
  rankProducts,
  getRecentlyViewedCategories,
  getTrendingProductIds,
  getRecentlyViewedProducts,
} from "@/shared/lib/recommendationEngine";

export type RecommendationType =
  | "related"
  | "trending"
  | "new-arrivals"
  | "frequently-bought-together"
  | "smart-related"
  | "recently-viewed";

interface ProductRecommendationsProps {
  type: RecommendationType;
  productId?: string;
  categoryId?: string;
  userId?: string;
  limit?: number;
  title?: string;
  className?: string;
  currentProductId?: string;
  category?: string;
  price?: number;
  excludeProductId?: string;
}

const DEFAULT_TITLES: Record<
  RecommendationType,
  { title: string; subtitle: string }
> = {
  related: {
    title: "You May Also Like",
    subtitle: "Similar items based on style and price",
  },
  trending: { title: "Trending Now", subtitle: "Most popular picks this week" },
  "new-arrivals": {
    title: "New Arrivals",
    subtitle: "Fresh drops just for you",
  },
  "frequently-bought-together": {
    title: "Frequently Bought Together",
    subtitle: "Complete the look",
  },
  "smart-related": {
    title: "You May Also Like",
    subtitle: "Handpicked based on style, price & your browsing",
  },
  "recently-viewed": {
    title: "Recently Viewed",
    subtitle: "Pick up where you left off",
  },
};

const TYPE_ICONS: Record<
  RecommendationType,
  { icon: typeof TrendingUp; className: string }
> = {
  related: { icon: Sparkles, className: "text-primary" },
  trending: { icon: TrendingUp, className: "text-amber-500" },
  "new-arrivals": { icon: Sparkles, className: "text-primary" },
  "frequently-bought-together": {
    icon: ShoppingCart,
    className: "text-primary",
  },
  "smart-related": { icon: Sparkles, className: "text-primary" },
  "recently-viewed": { icon: Clock, className: "text-muted-foreground" },
};

function LoadingSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="aspect-3/4 rounded-xl" />
      ))}
    </div>
  );
}

function ProductGrid({ products, limit }: { products: any[]; limit: number }) {
  const display = products.slice(0, limit);
  return (
    <div className="flex gap-3 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-visible sm:pb-0 sm:gap-5">
      {display.map((product) => (
        <div
          key={product.id}
          className="shrink-0 w-[44vw] sm:w-auto snap-start"
        >
          <ProductCard
            id={product.id}
            name={product.name}
            price={Number(product.sale_price ?? product.price)}
            originalPrice={
              product.sale_price ? Number(product.price) : undefined
            }
            imageUrl={product.image_url}
            category={product.category}
            stock={product.stock}
          />
        </div>
      ))}
    </div>
  );
}

function FBTBundle({
  products,
  currentProductId,
  price,
}: {
  products: any[];
  currentProductId: string;
  price: number;
}) {
  const { addToCart } = useCart();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);

  const bundleProducts = products
    .filter((p) => p.id !== currentProductId)
    .slice(0, 3);

  const toggleProduct = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleAddAllToCart = useCallback(async () => {
    if (selectedIds.size === 0) {
      toast.error("Select at least one product");
      return;
    }
    setIsAdding(true);
    try {
      await Promise.all(
        Array.from(selectedIds).map((id) => addToCart(id, null, 1)),
      );
      toast.success(`Added ${selectedIds.size} items to cart!`);
    } catch {
      toast.error("Failed to add items");
    } finally {
      setIsAdding(false);
    }
  }, [selectedIds, addToCart]);

  const bundleTotal = bundleProducts
    .filter((p) => selectedIds.has(p.id))
    .reduce(
      (sum, p) => sum + (p.sale_price ? Number(p.sale_price) : Number(p.price)),
      0,
    );

  if (bundleProducts.length === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row items-start gap-6">
      <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto pb-4 sm:pb-0 flex-1 scrollbar-hide">
        {bundleProducts.map((product, idx) => {
          const isSelected = selectedIds.has(product.id);
          const displayPrice = product.sale_price
            ? Number(product.sale_price)
            : Number(product.price);
          return (
            <div key={product.id} className="flex items-center gap-2 sm:gap-4">
              {idx > 0 && (
                <Plus className="h-5 w-5 text-muted-foreground shrink-0" />
              )}
              <button
                onClick={() => toggleProduct(product.id)}
                className={`relative shrink-0 w-28 sm:w-36 rounded-xl overflow-hidden border-2 transition-all ${
                  isSelected
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border/50 opacity-60"
                }`}
              >
                <div className="aspect-square bg-muted/30 overflow-hidden">
                  <img
                    src={product.image_url || ""}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-2 text-left">
                  <p className="text-xs font-medium line-clamp-1">
                    {product.name}
                  </p>
                  <p className="text-xs font-bold text-primary">
                    {formatCurrency(displayPrice)}
                  </p>
                </div>
                <div
                  className={`absolute top-1.5 right-1.5 h-5 w-5 rounded-full flex items-center justify-center text-[10px] transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Check className="h-3 w-3" />
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <div className="w-full sm:w-auto sm:min-w-50 flex flex-col items-stretch gap-3 p-4 rounded-xl bg-muted/30 border border-border/50">
        <div className="text-center sm:text-left">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Bundle Price
          </p>
          <p className="text-2xl font-bold text-foreground">
            {formatCurrency(bundleTotal)}
          </p>
          <p className="text-xs text-muted-foreground">
            {selectedIds.size} item{selectedIds.size !== 1 ? "s" : ""} selected
          </p>
        </div>
        <Button
          onClick={handleAddAllToCart}
          disabled={isAdding || selectedIds.size === 0}
          className="gradient-primary h-12 rounded-xl font-bold text-sm"
        >
          {isAdding ? (
            <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <ShoppingCart className="h-4 w-4 mr-2" />
              Add {selectedIds.size} to Cart
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export function ProductRecommendations({
  type,
  productId,
  limit = 6,
  title,
  className = "",
  currentProductId,
  category,
  price,
  excludeProductId,
}: ProductRecommendationsProps) {
  const defaults = DEFAULT_TITLES[type];
  const iconConfig = TYPE_ICONS[type];
  const sectionTitle = title ?? defaults.title;

  const queryKey = [
    "recommendations",
    type,
    { productId, limit, currentProductId, category, price },
  ];

  const { data: products = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      switch (type) {
        case "related": {
          if (!currentProductId || !category) return [];
          const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("category", category)
            .neq("id", currentProductId)
            .gt("stock", 0)
            .limit(limit);
          if (error) throw error;
          return (data || []).sort(
            (a, b) =>
              Math.abs(a.price - (price ?? 0)) -
              Math.abs(b.price - (price ?? 0)),
          );
        }

        case "smart-related": {
          if (!currentProductId || !category) return [];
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
            data.map((p: any) => ({ ...p, price: Number(p.price) })),
            {
              currentProduct: {
                id: currentProductId,
                name: "",
                price: price ?? 0,
                category,
                stock: 1,
              },
              recentCategories,
              trendingIds,
            },
            limit,
          );
        }

        case "trending": {
          const trendingIds = getTrendingProductIds(limit);
          if (trendingIds.length > 0) {
            const { data, error } = await supabase
              .from("products")
              .select("*")
              .in("id", trendingIds)
              .gt("stock", 0);
            if (!error && data && data.length >= 3) {
              return trendingIds
                .map((id) => data.find((p) => p.id === id))
                .filter((p): p is NonNullable<typeof p> => p != null);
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
        }

        case "new-arrivals": {
          const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("is_new_arrival", true)
            .gt("stock", 0)
            .order("created_at", { ascending: false })
            .limit(limit);
          if (error) throw error;
          return data || [];
        }

        case "frequently-bought-together": {
          if (!currentProductId || !category) return [];
          const minPrice = (price ?? 0) * 0.7;
          const maxPrice = (price ?? 0) * 1.3;
          const { data, error } = await supabase
            .from("products")
            .select("id, name, price, image_url, category, stock, sale_price")
            .eq("category", category)
            .neq("id", currentProductId)
            .gt("stock", 0)
            .gte("price", minPrice)
            .lte("price", maxPrice)
            .limit(3);
          if (error) throw error;
          return (data || []).map((p: any) => ({
            ...p,
            price: Number(p.price),
          }));
        }

        case "recently-viewed": {
          return getRecentlyViewedProducts()
            .filter((p) => p.id !== excludeProductId)
            .slice(0, limit);
        }

        default:
          return [];
      }
    },
    staleTime: 300_000,
    enabled:
      type !== "recently-viewed" && type !== "trending"
        ? !!currentProductId
        : true,
  });

  if (isLoading) {
    return (
      <section
        className={`py-10 md:py-14 ${type === "related" || type === "frequently-bought-together" ? "border-t border-border/50" : ""} ${className}`}
      >
        <div className="container mx-auto px-4">
          {type !== "related" && (
            <SectionHeader
              icon={iconConfig.icon}
              iconClassName={iconConfig.className}
              title={sectionTitle}
              subtitle={defaults.subtitle}
              viewAllLink={
                type === "new-arrivals"
                  ? "/new-arrivals"
                  : type === "trending"
                    ? "/products?sort=popular"
                    : type === "recently-viewed"
                      ? "/products"
                      : undefined
              }
              viewAllLabel={
                type === "recently-viewed" ? "Browse More" : undefined
              }
            />
          )}
          {type === "related" && (
            <div className="mb-8">
              <h2 className="text-3xl font-bold mb-2">{sectionTitle}</h2>
              <p className="text-muted-foreground">{defaults.subtitle}</p>
            </div>
          )}
          <LoadingSkeleton
            count={type === "frequently-bought-together" ? 3 : limit}
          />
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section
      className={`py-10 md:py-14 ${type === "frequently-bought-together" ? "border-t border-border/50" : type === "related" ? "py-16 border-t" : ""} ${className}`}
    >
      <div className="container mx-auto px-4">
        {type === "related" ? (
          <div className="mb-8">
            <h2 className="text-3xl font-bold mb-2">{sectionTitle}</h2>
            <p className="text-muted-foreground">{defaults.subtitle}</p>
          </div>
        ) : type === "frequently-bought-together" ? (
          <SectionHeader
            icon={iconConfig.icon}
            iconClassName={iconConfig.className}
            title={sectionTitle}
            subtitle={defaults.subtitle}
          />
        ) : (
          <SectionHeader
            icon={iconConfig.icon}
            iconClassName={iconConfig.className}
            title={sectionTitle}
            subtitle={defaults.subtitle}
            viewAllLink={
              type === "new-arrivals"
                ? "/new-arrivals"
                : type === "trending"
                  ? "/products?sort=popular"
                  : type === "recently-viewed"
                    ? "/products"
                    : undefined
            }
            viewAllLabel={
              type === "recently-viewed" ? "Browse More" : undefined
            }
          />
        )}

        {type === "frequently-bought-together" ? (
          <FBTBundle
            products={products}
            currentProductId={currentProductId ?? ""}
            price={price ?? 0}
          />
        ) : type === "related" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, limit).map((product: any) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                price={Number(product.sale_price ?? product.price)}
                originalPrice={
                  product.sale_price ? Number(product.price) : undefined
                }
                imageUrl={product.image_url}
                category={product.category}
                stock={product.stock}
              />
            ))}
          </div>
        ) : (
          <ProductGrid products={products} limit={limit} />
        )}
      </div>
    </section>
  );
}
