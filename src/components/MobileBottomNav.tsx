import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  LayoutGrid,
  ShoppingCart,
  User,
  Heart,
} from "lucide-react";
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
      requiresAuth: false,
      showBadge: true,
      badgeCount: favoriteCount,
    },
    { to: "/profile", icon: User, label: "Account", requiresAuth: true },
  ];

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
      {/* Gradient overlay for depth */}
      <div className="absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-background/80 to-transparent pointer-events-none" />

      {/* Frosted glass background */}
      <div className="absolute inset-0 bg-gradient-to-t from-card via-card/95 to-card/90 backdrop-blur-2xl border-t border-border/40 shadow-[0_-4px_20px_rgba(0,0,0,0.2)]" />

      <div className="relative flex items-stretch justify-around h-16 px-2">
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
              className="relative flex flex-col items-center justify-center gap-1 flex-1 min-h-[44px] transition-all duration-300 group"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active background glow */}
              {isActive && (
                <motion.div
                  layoutId="mobileNavGlow"
                  className="absolute inset-0 bg-gradient-to-t from-primary/20 via-primary/10 to-transparent rounded-2xl"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              {/* Active top indicator */}
              {isActive && (
                <motion.div
                  layoutId="mobileNavIndicator"
                  className="absolute -top-px inset-x-4 h-0.5 rounded-b-full bg-gradient-to-r from-primary/60 via-primary to-primary/60 shadow-[0_2px_8px_hsl(var(--primary)/0.5)]"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              <div className="relative z-10">
                <motion.div
                  animate={
                    isActive ? { scale: 1.15, y: -2 } : { scale: 1, y: 0 }
                  }
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  className="relative"
                >
                  {/* Icon container */}
                  <div
                    className={`relative p-2 rounded-xl transition-all duration-300 ${
                      isActive
                        ? "bg-primary/15"
                        : "group-active:bg-muted/50"
                    }`}
                  >
                    <item.icon
                      className={`h-5 w-5 transition-all duration-300 ${
                        isActive
                          ? "text-primary stroke-[2.5] drop-shadow-[0_2px_4px_hsl(var(--primary)/0.4)]"
                          : "text-muted-foreground stroke-[2] group-active:scale-90"
                      }`}
                    />
                  </div>

                  {/* Badge */}
                  {item.showBadge &&
                    item.badgeCount &&
                    item.badgeCount > 0 && (
                      <AnimatePresence>
                        <motion.span
                          initial={{ scale: 0, rotate: -180 }}
                          animate={{ scale: 1, rotate: 0 }}
                          exit={{ scale: 0, rotate: 180 }}
                          className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full gradient-primary text-[10px] font-bold text-primary-foreground shadow-lg ring-2 ring-background px-1.5"
                        >
                          {item.badgeCount > 99 ? "99+" : item.badgeCount}
                        </motion.span>
                      </AnimatePresence>
                    )}
                </motion.div>
              </div>

              {/* Label */}
              <motion.span
                animate={{
                  opacity: isActive ? 1 : 0.7,
                  y: isActive ? 0 : 1,
                }}
                className={`text-[10px] leading-none transition-all duration-300 font-semibold ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </motion.span>

              {/* Tap ripple */}
              <motion.div
                className="absolute inset-0 rounded-2xl"
                whileTap={{ scale: 0.95 }}
              />
            </Link>
          );
        })}
      </div>

      {/* Safe area spacer */}
      <div className="h-[env(safe-area-inset-bottom,0px)] bg-card" />
    </nav>
  );
});
