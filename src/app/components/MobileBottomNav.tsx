"use client";

/* src/components/MobileBottomNav.tsx */
import { memo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingBag, User, Heart } from "lucide-react";
import { useCart } from "@/app/providers/CartContext";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { useAuth } from "@/app/providers/AuthContext";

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
  const pathname = usePathname() || "/";
  const { cartCount } = useCart();
  const { favoriteCount } = useFavorites();
  const { isAuthenticated } = useAuth();

  const NAV_ITEMS: NavItem[] = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/products", icon: LayoutGrid, label: "Shop" },
    {
      to: "/cart",
      icon: ShoppingBag,
      label: "Bag",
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
  if (hiddenPrefixes.some((p) => pathname.startsWith(p))) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[300] border-t border-border bg-background md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      aria-label="Mobile navigation"
    >
      <ul className="flex">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.to === "/"
              ? pathname === "/"
              : pathname.startsWith(item.to + "/") || pathname === item.to;
          const href =
            item.requiresAuth && !isAuthenticated ? "/auth" : item.to;
          const count = item.showBadge ? (item.badgeCount ?? 0) : 0;
          return (
            <li key={item.to} className="flex-1">
              <Link
                href={href}
                aria-label={count > 0 ? `${item.label}, ${count}` : item.label}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-xs transition-colors duration-[var(--dur-short)] ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-x-5 top-0 h-0.5 bg-primary"
                    aria-hidden
                  />
                )}
                <span className="relative">
                  <item.icon
                    className="h-5 w-5"
                    strokeWidth={isActive ? 2 : 1.6}
                    aria-hidden
                  />
                  {count > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] font-semibold tabular-nums leading-none text-primary-foreground">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
});
