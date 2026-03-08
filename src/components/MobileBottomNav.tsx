import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Search, ShoppingCart, User } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatePresence, motion } from "framer-motion";

interface NavItem {
  to: string;
  icon: typeof Home;
  label: string;
  showBadge?: boolean;
  requiresAuth?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/products", icon: LayoutGrid, label: "Shop" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/cart", icon: ShoppingCart, label: "Cart", showBadge: true },
  { to: "/profile", icon: User, label: "Account", requiresAuth: true },
];

export const MobileBottomNav = memo(function MobileBottomNav() {
  const location = useLocation();
  const { cartCount } = useCart();
  const { isAuthenticated } = useAuth();

  const hiddenPrefixes = ["/admin", "/employee", "/checkout", "/auth"];
  if (hiddenPrefixes.some((prefix) => location.pathname.startsWith(prefix))) {
    return null;
  }

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 md:hidden"
      aria-label="Mobile navigation"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      {/* Frosted glass background */}
      <div className="absolute inset-0 bg-card/80 backdrop-blur-xl border-t border-border/30" />

      <div className="relative flex items-stretch justify-around h-16">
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
              className="relative flex flex-col items-center justify-center gap-1 flex-1 min-h-[44px] transition-colors"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active pill indicator */}
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute -top-px inset-x-3 h-[3px] rounded-b-full bg-primary shadow-[0_2px_8px_hsl(var(--primary)/0.5)]"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              <div className="relative">
                <motion.div
                  animate={isActive ? { scale: 1.15, y: -1 } : { scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <item.icon
                    className={`h-5 w-5 transition-colors duration-200 ${
                      isActive
                        ? "text-primary stroke-[2.5]"
                        : "text-muted-foreground stroke-[1.75]"
                    }`}
                  />
                </motion.div>

                {/* Cart badge */}
                {item.showBadge && (
                  <AnimatePresence>
                    {cartCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="absolute -top-1.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full gradient-primary text-[9px] font-bold text-primary-foreground shadow-md px-1"
                      >
                        {cartCount > 9 ? "9+" : cartCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                )}
              </div>

              <span
                className={`text-[10px] leading-none transition-colors duration-200 ${
                  isActive
                    ? "font-bold text-primary"
                    : "font-medium text-muted-foreground"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
});
