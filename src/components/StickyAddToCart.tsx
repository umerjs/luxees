import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface StickyAddToCartProps {
  productName: string;
  price: number;
  onAddToCart: () => void;
  disabled?: boolean;
}

export const StickyAddToCart = ({
  productName,
  price,
  onAddToCart,
  disabled,
}: StickyAddToCartProps) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const addToCartButton = document.getElementById("main-add-to-cart");
      if (addToCartButton) {
        const rect = addToCartButton.getBoundingClientRect();
        setIsVisible(rect.bottom < 0);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-16 md:bottom-0 left-0 right-0 bg-background/95 backdrop-blur-lg border-t border-border/50 shadow-[0_-4px_20px_hsl(0_0%_0%/0.1)] z-40 safe-area-bottom">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{productName}</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {formatCurrency(price)}
          </p>
        </div>
        <Button
          onClick={onAddToCart}
          disabled={disabled}
          className="gradient-primary btn-glow shrink-0 h-12 px-6 rounded-xl text-sm font-bold"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Add to Cart
        </Button>
      </div>
    </div>
  );
};
