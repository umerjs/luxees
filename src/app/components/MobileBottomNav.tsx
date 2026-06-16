/* src/components/MobileBottomNav.tsx */
import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, ShoppingCart, User, Heart } from "lucide-react";
import { useCart } from "@/features/cart/hooks/useCart";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { useAuth } from "@/app/providers/AuthContext";
import { AnimatePresence, motion } from "framer-motion";

interface NavItem {
  to: string;
  icon: typeof Home;
  label: string;
  showBadge?: boolean;
  badgeCount?: number;
  requiresAuth?: boolean;
  isCenter?: boolean;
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
      isCenter: true,
    },
    {
      to: "/wishlist",
      icon: Heart,
      label: "Saved",
      showBadge: true,
      badgeCount: favoriteCount,
    },
    { to: "/profile", icon: User, label: "Account", requiresAuth: true },
  ];

  const hiddenPrefixes = ["/admin", "/employee", "/checkout", "/auth"];
  if (hiddenPrefixes.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-50 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <nav
        className="relative flex items-center justify-around bg-card/95 backdrop-blur-2xl rounded-[32px] border border-border/30 shadow-[0_8px_40px_rgba(0,0,0,0.18),0_2px_0_rgba(255,255,255,0.06)_inset]"
        aria-label="Mobile navigation"
      >
        {/* Top shimmer line */}
        <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent rounded-full" />

        {NAV_ITEMS.map((item) => {
          const isActive =
            item.to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.to + "/") ||
                location.pathname === item.to;
          const href =
            item.requiresAuth && !isAuthenticated ? "/auth" : item.to;

          /* ── Center Cart FAB ── */
          if (item.isCenter) {
            return (
              <div
                key={item.to}
                className="relative flex flex-col items-center flex-1 -mt-7"
              >
                <Link
                  to={href}
                  className="flex flex-col items-center"
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                >
                  <motion.div
                    whileTap={{ scale: 0.86 }}
                    animate={
                      isActive ? { y: -2, scale: 1.05 } : { y: 0, scale: 1 }
                    }
                    transition={{ type: "spring", stiffness: 400, damping: 22 }}
                    className="relative w-[58px] h-[58px] rounded-2xl flex items-center justify-center bg-gradient-to-br from-primary via-amber-500 to-orange-500 shadow-[0_6px_24px_rgba(249,115,22,0.5)]"
                  >
                    {/* Inner gloss */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/20 to-transparent" />
                    <ShoppingCart
                      className="relative z-10 h-[26px] w-[26px] text-white"
                      strokeWidth={2}
                    />

                    {/* Pulse ring when active */}
                    {isActive && (
                      <motion.div
                        initial={{ scale: 1, opacity: 0.6 }}
                        animate={{ scale: 1.5, opacity: 0 }}
                        transition={{
                          duration: 1.2,
                          repeat: Infinity,
                          ease: "easeOut",
                        }}
                        className="absolute inset-0 rounded-2xl border-2 border-primary"
                      />
                    )}

                    {/* Badge */}
                    <AnimatePresence>
                      {item.showBadge &&
                        item.badgeCount &&
                        item.badgeCount > 0 && (
                          <motion.span
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                            className="absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-white text-[9px] font-black text-primary shadow-md px-1"
                          >
                            {item.badgeCount > 99 ? "99+" : item.badgeCount}
                          </motion.span>
                        )}
                    </AnimatePresence>
                  </motion.div>

                  <motion.span
                    animate={{ opacity: isActive ? 1 : 0.75 }}
                    className="mt-1 mb-2.5 text-[9px] font-black tracking-widest uppercase text-primary"
                  >
                    {item.label}
                  </motion.span>
                </Link>
              </div>
            );
          }

          /* ── Standard Tab ── */
          return (
            <Link
              key={item.to}
              to={href}
              className="relative flex flex-col items-center justify-center flex-1 py-3 group"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active pill background */}
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId="mobileNavActive"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute inset-x-1 inset-y-1 rounded-2xl bg-primary/12"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </AnimatePresence>

              {/* Icon */}
              <div className="relative">
                <motion.div
                  animate={
                    isActive ? { scale: 1.2, y: -1 } : { scale: 1, y: 0 }
                  }
                  whileTap={{ scale: 0.82 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <item.icon
                    className={`h-[22px] w-[22px] transition-colors ${
                      isActive ? "text-primary" : "text-muted-foreground/60"
                    }`}
                    strokeWidth={isActive ? 2.5 : 1.75}
                  />
                </motion.div>

                {/* Badge */}
                <AnimatePresence>
                  {item.showBadge && item.badgeCount && item.badgeCount > 0 && (
                    <motion.span
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0 }}
                      className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary text-[9px] font-black text-primary-foreground shadow px-0.5"
                    >
                      {item.badgeCount > 99 ? "99+" : item.badgeCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {/* Label */}
              <motion.span
                animate={{ opacity: isActive ? 1 : 0.45 }}
                transition={{ duration: 0.2 }}
                className={`mt-1 text-[9px] font-bold tracking-widest uppercase ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </motion.span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
});
