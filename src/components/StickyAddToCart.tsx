import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ShoppingCart, Zap } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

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
  const navigate = useNavigate();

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

  const handleBuyNow = () => {
    onAddToCart();
    setTimeout(() => navigate("/checkout"), 300);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-16 md:bottom-0 left-0 right-0 bg-background/95 backdrop-blur-lg border-t border-border/50 shadow-[0_-4px_20px_hsl(0_0%_0%/0.1)] z-40 md:safe-area-bottom">
      <div className="container mx-auto px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0 hidden sm:block">
          <p className="font-semibold text-sm truncate">{productName}</p>
          <p className="text-base font-bold text-foreground">
            {formatCurrency(price)}
          </p>
        </div>
        <p className="text-base font-bold text-foreground sm:hidden flex-shrink-0">
          {formatCurrency(price)}
        </p>
        <Button
          onClick={onAddToCart}
          disabled={disabled}
          variant="outline"
          className="shrink-0 h-12 px-4 sm:px-6 rounded-xl text-sm font-bold border-2 border-primary text-primary hover:bg-primary/10"
        >
          <ShoppingCart className="h-4 w-4 mr-1.5" />
          <span className="hidden sm:inline">Add to Cart</span>
          <span className="sm:hidden">Cart</span>
        </Button>
        <Button
          onClick={handleBuyNow}
          disabled={disabled}
          className="shrink-0 h-12 px-4 sm:px-6 rounded-xl text-sm font-bold gradient-primary btn-glow"
        >
          <Zap className="h-4 w-4 mr-1.5" />
          Buy Now
        </Button>
      </div>
    </div>
  );
};
