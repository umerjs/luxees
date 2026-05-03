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
          className="fixed bottom-0 inset-x-0 z-40 lg:hidden pb-[env(safe-area-inset-bottom)]"
        >
          {/* Refined Glassmorphism bar */}
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 shadow-[0_-8px_30px_rgba(0,0,0,0.05)] dark:shadow-[0_-8px_30px_rgba(0,0,0,0.4)]">
            <div className="px-4 py-3 sm:px-6 flex items-center justify-between gap-4">
              
              {/* Price Area */}
              <div className="flex flex-col flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                  Total Price
                </p>
                <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                  {formatCurrency(price)}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={onAddToCart}
                  disabled={disabled}
                  className="h-12 sm:h-14 px-6 sm:px-8 rounded-full text-sm sm:text-base font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span>Add to Collection</span>
                </button>
              </div>
              
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
