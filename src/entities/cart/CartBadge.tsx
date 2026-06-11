import { useCart } from "@/app/providers/CartContext";
import { motion, AnimatePresence } from "framer-motion";
import { memo } from "react";

/**
 * CartBadge - Real-time cart count badge component
 * 
 * Shows the current cart item count with smooth animations.
 * Updates instantly when items are added/removed.
 * 
 * @example
 * <CartBadge /> // Shows "0" if cart is empty
 * <CartBadge /> // Shows "5" if 5 items in cart
 */
export const CartBadge = memo(function CartBadge() {
  const { cartCount } = useCart();

  if (cartCount === 0) {
    return null; // Don't show badge if empty
  }

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.5, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-xs font-bold shadow-lg"
      aria-label={`Cart contains ${cartCount} item${cartCount !== 1 ? 's' : ''}`}
    >
      {cartCount > 99 ? "99+" : cartCount}
    </motion.div>
  );
});
