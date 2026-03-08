import { useState, useEffect } from "react";
import { ShoppingCart, Zap } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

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

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-16 md:bottom-0 left-0 right-0 z-40 md:safe-area-bottom"
        >
          {/* Frosted glass bar */}
          <div className="bg-card/85 backdrop-blur-xl border-t border-border/30 shadow-[0_-8px_32px_hsl(0_0%_0%/0.12)]">
            <div className="container mx-auto px-4 py-3 flex items-center gap-3">
              {/* Product info — desktop */}
              <div className="flex-1 min-w-0 hidden sm:block">
                <p className="font-semibold text-sm truncate text-foreground">
                  {productName}
                </p>
                <p className="text-lg font-bold text-primary">
                  {formatCurrency(price)}
                </p>
              </div>

              {/* Price — mobile */}
              <p className="text-lg font-bold text-primary sm:hidden flex-shrink-0">
                {formatCurrency(price)}
              </p>

              {/* Add to Cart */}
              <button
                onClick={onAddToCart}
                disabled={disabled}
                className="shrink-0 h-12 px-5 sm:px-7 rounded-xl text-sm font-bold border-2 border-primary text-primary hover:bg-primary/10 active:scale-[0.97] transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">Add to Cart</span>
                <span className="sm:hidden">Cart</span>
              </button>

              {/* Buy Now */}
              <button
                onClick={handleBuyNow}
                disabled={disabled}
                className="shrink-0 h-12 px-5 sm:px-7 rounded-xl text-sm font-bold gradient-primary text-primary-foreground shadow-lg hover:shadow-xl active:scale-[0.97] transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Zap className="h-4 w-4" />
                Buy Now
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
