import { memo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  LayoutGrid,
  Search,
  ShoppingCart,
  User,
  Heart,
  Sparkles,
  X,
} from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "./ui/button";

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
  const [showQuickActions, setShowQuickActions] = useState(false);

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
    { to: "/wishlist", icon: Heart, label: "Wishlist", requiresAuth: false, showBadge: true, badgeCount: favoriteCount },
    { to: "/profile", icon: User, label: "Account", requiresAuth: true },
  ];

  const hiddenPrefixes = ["/admin", "/employee", "/checkout", "/auth"];
  if (hiddenPrefixes.some((prefix) => location.pathname.startsWith(prefix))) {
    return null;
  }

  return (
    <>
      {/* Floating Action Button for Quick Actions */}
      <AnimatePresence>
        {showQuickActions && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="fixed bottom-20 right-4 z-50 md:hidden"
          >
            <div className="bg-card/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-border/50 p-3 space-y-2 min-w-[160px]">
              <Link
                to="/search"
                onClick={() => setShowQuickActions(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-amber-500/10 transition-colors"
              >
                <Search className="h-5 w-5 text-amber-500" />
                <span className="text-sm font-medium">Search</span>
              </Link>
              <Link
                to="/sale"
                onClick={() => setShowQuickActions(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-amber-500/10 transition-colors"
              >
                <Sparkles className="h-5 w-5 text-amber-500" />
                <span className="text-sm font-medium">Sale</span>
              </Link>
              <button
                onClick={() => setShowQuickActions(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-500/10 transition-colors w-full text-left"
              >
                <X className="h-5 w-5 text-red-500" />
                <span className="text-sm font-medium text-red-500">Close</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Bottom Navigation */}
      <nav
        className="fixed bottom-0 inset-x-0 z-50 md:hidden"
        aria-label="Mobile navigation"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* Gradient overlay for depth */}
        <div className="absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-background/80 to-transparent pointer-events-none" />

        {/* Frosted glass background with enhanced styling */}
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/95 to-card/90 backdrop-blur-2xl border-t border-border/40 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]" />

        <div className="relative flex items-stretch justify-around h-16 px-2">
          {NAV_ITEMS.map((item, index) => {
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
                    className="absolute inset-0 bg-gradient-to-t from-amber-500/20 via-amber-500/10 to-transparent rounded-2xl"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}

                {/* Active top indicator */}
                {isActive && (
                  <motion.div
                    layoutId="mobileNavIndicator"
                    className="absolute -top-px inset-x-4 h-1 rounded-b-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-[0_2px_12px_rgba(251,146,60,0.6)]"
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
                    {/* Icon container with gradient background when active */}
                    <div
                      className={`relative p-2 rounded-xl transition-all duration-300 ${
                        isActive
                          ? "bg-gradient-to-br from-amber-500/20 to-orange-500/20"
                          : "group-active:bg-muted/50"
                      }`}
                    >
                      <item.icon
                        className={`h-5 w-5 transition-all duration-300 ${
                          isActive
                            ? "text-amber-500 stroke-[2.5] drop-shadow-[0_2px_4px_rgba(251,146,60,0.3)]"
                            : "text-muted-foreground stroke-[2] group-active:scale-90"
                        }`}
                      />
                    </div>

                    {/* Badge for cart/notifications */}
                    {item.showBadge &&
                      item.badgeCount &&
                      item.badgeCount > 0 && (
                        <AnimatePresence>
                          <motion.span
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0, rotate: 180 }}
                            className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-[10px] font-bold text-white shadow-lg ring-2 ring-background px-1.5"
                          >
                            {item.badgeCount > 99 ? "99+" : item.badgeCount}
                          </motion.span>
                        </AnimatePresence>
                      )}
                  </motion.div>
                </div>

                {/* Label with smooth transition */}
                <motion.span
                  animate={{
                    opacity: isActive ? 1 : 0.7,
                    y: isActive ? 0 : 1,
                  }}
                  className={`text-[10px] leading-none transition-all duration-300 font-semibold ${
                    isActive ? "text-amber-500" : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </motion.span>

                {/* Ripple effect on tap */}
                <motion.div
                  className="absolute inset-0 rounded-2xl"
                  whileTap={{ scale: 0.95 }}
                />
              </Link>
            );
          })}
        </div>

        {/* Safe area spacer for devices with notches */}
        <div className="h-[env(safe-area-inset-bottom,0px)] bg-card" />
      </nav>

      {/* Floating Quick Action Button */}
      <motion.button
        onClick={() => setShowQuickActions(!showQuickActions)}
        className="fixed bottom-20 right-4 z-40 md:hidden w-14 h-14 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 shadow-2xl flex items-center justify-center"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        animate={{
          rotate: showQuickActions ? 45 : 0,
        }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <Sparkles className="h-6 w-6 text-white" />
        {/* Pulse ring animation */}
        <motion.div
          className="absolute inset-0 rounded-full bg-amber-500/30"
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.5, 0, 0.5],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </motion.button>
    </>
  );
});
