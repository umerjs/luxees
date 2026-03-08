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
  { to: "/products", icon: LayoutGrid, label: "Categories" },
  { to: "/search", icon: Search, label: "Search" },
  { to: "/cart", icon: ShoppingCart, label: "Cart", showBadge: true },
  { to: "/profile", icon: User, label: "Profile", requiresAuth: true },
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
      className="fixed bottom-0 inset-x-0 z-50 bg-background border-t border-border/50 shadow-[0_-2px_12px_hsl(0_0%_0%/0.06)] md:hidden"
      aria-label="Mobile navigation"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="flex items-stretch justify-around h-14">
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
              className={`relative flex flex-col items-center justify-center gap-0.5 flex-1 min-h-[44px] transition-colors ${
                isActive
                  ? "text-primary"
                  : "text-muted-foreground active:text-foreground"
              }`}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              <div className="relative">
                <item.icon
                  className={`h-5 w-5 ${isActive ? "stroke-[2.5]" : "stroke-[1.75]"}`}
                />
                {item.showBadge && (
                  <AnimatePresence>
                    {cartCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="absolute -top-1 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground"
                      >
                        {cartCount > 9 ? "9+" : cartCount}
                      </motion.span>
                    )}
                  </AnimatePresence>
                )}
              </div>
              <span className={`text-[10px] leading-none ${isActive ? "font-semibold" : "font-medium"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
});
