/* src/components/MobileBottomNav.tsx */
import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, ShoppingCart, User, Heart } from "lucide-react";

import { useCart } from "@/hooks/useCart";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatePresence, motion } from "framer-motion";

interface NavItem {
  to: string;
  icon: typeof Home;
  label: string;
  showBadge?: boolean;
  badgeCount?: number;
  requiresAuth?: boolean;
}

/* --------------------------------------------------------------
   MobileBottomNav – a safe‑area‑aware, overflow‑clipped bottom bar
   -------------------------------------------------------------- */
export const MobileBottomNav = memo(function MobileBottomNav() {
  const location = useLocation();
  const { cartCount } = useCart();
  const { favoriteCount } = useFavorites();
  const { isAuthenticated } = useAuth();

  const NAV_ITEMS: NavItem[] = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/products", icon: LayoutGrid, label: "Shop" },
    {
      to: "/cart",
      icon: ShoppingCart,
      label: "Cart",
      showBadge: true,
      badgeCount: cartCount,
    },
    {
      to: "/wishlist",
      icon: Heart,
      label: "Wishlist",
      showBadge: true,
      badgeCount: favoriteCount,
    },
    { to: "/profile", icon: User, label: "Account", requiresAuth: true },
  ];

  /* Hide the bar on routes where it isn’t needed */
  const hiddenPrefixes = ["/admin", "/employee", "/checkout", "/auth"];
  if (hiddenPrefixes.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 flex h-16 items-center bg-card/95 backdrop-blur-xl border-t border-border/40
                 overflow-hidden pb-[env(safe-area-inset-bottom,0px)] md:hidden"
      aria-label="Mobile navigation"
    >
      {/* Frosted‑glass background */}
      <div className="absolute inset-0 bg-gradient-to-t from-card via-card/95 to-card/90" />

      {/* Gradient overlay for depth (optional) */}
      <div className="absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-background/80 to-transparent pointer-events-none" />

      {/* Navigation items */}
      <div className="relative flex w-full justify-between px-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.to);

          const href =
            item.requiresAuth && !isAuthenticated ? "/auth" : item.to;

          return (
            <Link
              key={item.to}
              to={href}
              className="relative flex flex-col items-center justify-center flex-1 py-2 group"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active background glow – stays inside the link bounds */}
              {isActive && (
                <motion.div
                  layoutId="mobileNavGlow"
                  className="absolute inset-0 rounded-xl bg-primary/10"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              {/* Icon + optional badge */}
              <div className="relative flex items-center">
                <motion.div
                  className="flex items-center justify-center rounded-xl p-2"
                  animate={
                    isActive ? { scale: 1.12, y: -2 } : { scale: 1, y: 0 }
                  }
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <item.icon
                    className={`h-5 w-5 ${
                      isActive ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                </motion.div>

                {/* Badge – positioned inside the icon wrapper so it never pushes the icon out */}
                {item.showBadge && item.badgeCount && item.badgeCount > 0 && (
                  <AnimatePresence>
                    <motion.span
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 180 }}
                      className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-md"
                    >
                      {item.badgeCount > 99 ? "99+" : item.badgeCount}
                    </motion.span>
                  </AnimatePresence>
                )}
              </div>

              {/* Label */}
              <motion.span
                className={`mt-1 text-xs font-medium ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
                animate={{ opacity: isActive ? 1 : 0.7 }}
                transition={{ duration: 0.2 }}
              >
                {item.label}
              </motion.span>

              {/* Tap ripple (optional) */}
              <motion.div
                className="absolute inset-0 rounded-xl"
                whileTap={{ scale: 0.95 }}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
});
