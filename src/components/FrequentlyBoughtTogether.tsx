import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { SectionHeader } from "./SectionHeader";
import { Skeleton } from "./ui/skeleton";
import { ShoppingCart, Plus, Check } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/hooks/useCart";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

interface FrequentlyBoughtTogetherProps {
  currentProductId: string;
  category: string;
  price: number;
}

export const FrequentlyBoughtTogether = ({
  currentProductId,
  category,
  price,
}: FrequentlyBoughtTogetherProps) => {
  const { addToCart } = useCart();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["frequently-bought", currentProductId, category],
    queryFn: async () => {
      // Get products in the same category within ±30% price range
      const minPrice = price * 0.7;
      const maxPrice = price * 1.3;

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
      return (data || []).map((p) => ({ ...p, price: Number(p.price) }));
    },
    staleTime: 15 * 60 * 1000,
  });

  // Initialize selected IDs when products load
  const allSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id));

  const toggleProduct = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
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
      const promises = Array.from(selectedIds).map((id) =>
        addToCart(id, null, 1),
      );
      await Promise.all(promises);
      toast.success(`Added ${selectedIds.size} items to cart!`);
    } catch {
      toast.error("Failed to add items");
    } finally {
      setIsAdding(false);
    }
  }, [selectedIds, addToCart]);

  const bundleTotal = products
    .filter((p) => selectedIds.has(p.id))
    .reduce((sum, p) => sum + (p.sale_price ? Number(p.sale_price) : p.price), 0);

  if (isLoading) {
    return (
      <section className="py-10 md:py-14 border-t border-border/50">
        <div className="container mx-auto px-4">
          <SectionHeader
            title="Frequently Bought Together"
            subtitle="Complete the look"
          />
          <div className="flex items-center gap-4 overflow-x-auto pb-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="w-32 h-44 rounded-xl flex-shrink-0" />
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
          title="Frequently Bought Together"
          subtitle="Complete the look"
        />

        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Product bundle row */}
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto pb-4 sm:pb-0 flex-1 scrollbar-hide">
            {products.map((product, idx) => {
              const isSelected = selectedIds.has(product.id);
              const displayPrice = product.sale_price
                ? Number(product.sale_price)
                : product.price;

              return (
                <div key={product.id} className="flex items-center gap-2 sm:gap-4">
                  {idx > 0 && (
                    <Plus className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  )}
                  <button
                    onClick={() => toggleProduct(product.id)}
                    className={`relative flex-shrink-0 w-28 sm:w-36 rounded-xl overflow-hidden border-2 transition-all ${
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
                    {/* Selection indicator */}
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

          {/* Bundle CTA */}
          <div className="w-full sm:w-auto sm:min-w-[200px] flex flex-col items-stretch gap-3 p-4 rounded-xl bg-muted/30 border border-border/50">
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
              className="gradient-primary btn-glow h-12 rounded-xl font-bold text-sm"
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
      </div>
    </section>
  );
};
