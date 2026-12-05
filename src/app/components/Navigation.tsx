"use client";

import {
  ShoppingBag,
  User,
  Menu,
  Search,
  X,
  Heart,
  LogOut,
  Settings,
  Package,
  Sun,
  Moon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import { useCart } from "@/app/providers/CartContext";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/app/providers/AuthContext";
import { useTheme } from "@/app/providers/ThemeContext";
import { SearchBar } from "@/features/products/components/SearchBar";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import { cn } from "@/shared/lib/utils";

interface NavLink {
  to: string;
  label: string;
  highlight?: boolean;
}

const NAV_LINKS: NavLink[] = [
  { to: "/products", label: "Shop all" },
  { to: "/products?category=men", label: "Men" },
  { to: "/products?category=women", label: "Women" },
  { to: "/new-arrivals", label: "New arrivals" },
  { to: "/sale", label: "Sale", highlight: true },
];

const FOOT_LINKS = [
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/shipping", label: "Shipping" },
  { to: "/faq", label: "FAQ" },
  { to: "/returns", label: "Returns" },
];

/* A quiet icon control: 40px visual, 44px hit area, one hover signal (ink). */
const iconButton =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors duration-[var(--dur-short)] ease-[var(--ease-out)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]";

const Count = ({ value }: { value: number }) =>
  value > 0 ? (
    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] font-semibold tabular-nums leading-none text-primary-foreground">
      {value > 99 ? "99+" : value}
    </span>
  ) : null;

export const Navigation = () => {
  const { settings } = useStoreSettings();
  const { cartCount } = useCart();
  const { favoriteCount } = useFavorites();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const pathname = usePathname() || "/";
  const navigate = useCallback((path: string) => router.push(path), [router]);
  const { user, isAuthenticated, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isMobile = useIsMobile();
  const isDark = theme === "dark";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = useCallback(async () => {
    await signOut();
    toast("Signed out");
    navigate("/");
  }, [signOut, navigate]);

  const closeMobile = useCallback(() => setMobileMenuOpen(false), []);
  const handleCloseSearch = useCallback(() => setSearchOpen(false), []);

  const isLinkActive = useCallback(
    (to: string) => {
      const base = to.split("?")[0];
      if (to.includes("?")) return false;
      return pathname === base || pathname.startsWith(base + "/");
    },
    [pathname],
  );

  const storeName = settings.store_name;
  const accountLinks = useMemo(
    () => [
      { to: "/profile", label: "Profile", icon: User },
      { to: "/orders", label: "Orders", icon: Package },
      { to: "/wishlist", label: "Wishlist", icon: Heart },
      { to: "/account-settings", label: "Account settings", icon: Settings },
    ],
    [],
  );

  return (
    <>
      <nav
        aria-label="Main"
        className={cn(
          "smart-nav sticky top-0 z-[300] w-full border-b bg-background transition-colors duration-[var(--dur-short)]",
          scrolled ? "border-border" : "border-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-4 sm:px-6 lg:h-[72px] lg:px-16">
          <Link
            href="/"
            id="nav-logo"
            aria-label={`${storeName} home`}
            className="shrink-0 font-display text-[1.625rem] font-semibold leading-none tracking-[-0.01em] text-foreground lg:text-[1.875rem]"
          >
            {storeName}
          </Link>

          <ul className="ml-6 hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.to);
              return (
                <li key={link.to}>
                  <Link
                    href={link.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative py-2 text-[0.9375rem] transition-colors duration-[var(--dur-short)]",
                      link.highlight
                        ? "text-primary hover:text-foreground"
                        : active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-[var(--dur-short)]",
                      active
                        ? "after:scale-x-100"
                        : "after:scale-x-0 hover:after:scale-x-100",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              className={iconButton}
              aria-label={searchOpen ? "Close search" : "Search products"}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((o) => !o)}
            >
              {searchOpen ? (
                <X className="h-[18px] w-[18px]" />
              ) : (
                <Search className="h-[18px] w-[18px]" />
              )}
            </button>

            <button
              type="button"
              className={cn(iconButton, "hidden md:inline-flex")}
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? (
                <Sun className="h-[18px] w-[18px]" />
              ) : (
                <Moon className="h-[18px] w-[18px]" />
              )}
            </button>

            <Link
              href="/wishlist"
              className={cn(iconButton, "hidden sm:inline-flex")}
              aria-label={`Wishlist${favoriteCount ? `, ${favoriteCount} saved` : ""}`}
            >
              <Heart className="h-[18px] w-[18px]" />
              <Count value={favoriteCount} />
            </Link>

            <Link
              href="/cart"
              className={iconButton}
              aria-label={`Bag${cartCount ? `, ${cartCount} items` : ""}`}
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              <Count value={cartCount} />
            </Link>

            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(iconButton, "hidden md:inline-flex")}
                    aria-label="Account menu"
                  >
                    <User className="h-[18px] w-[18px]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-60 rounded-md border border-border bg-popover p-1 shadow-[var(--shadow-card)]"
                >
                  <div className="px-3 py-2.5">
                    <p className="text-sm text-muted-foreground">Signed in as</p>
                    <p className="truncate text-sm text-foreground">
                      {user.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  {accountLinks.map(({ to, label, icon: Icon }) => (
                    <DropdownMenuItem
                      key={to}
                      onClick={() => navigate(to)}
                      className="cursor-pointer gap-2.5 px-3 py-2.5"
                    >
                      <Icon className="h-4 w-4 text-muted-foreground" />
                      {label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer gap-2.5 px-3 py-2.5 text-destructive"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="ml-2 hidden items-center gap-5 lg:flex">
                <Link
                  href="/auth"
                  className="text-[0.9375rem] text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth?tab=signup"
                  className="text-[0.9375rem] text-foreground underline decoration-primary underline-offset-[6px] transition-colors duration-[var(--dur-short)] hover:text-primary"
                >
                  Create account
                </Link>
              </div>
            )}

            {!isAuthenticated && (
              <Link
                href="/auth"
                className={cn(iconButton, "hidden md:inline-flex lg:hidden")}
                aria-label="Sign in"
              >
                <User className="h-[18px] w-[18px]" />
              </Link>
            )}

            <button
              type="button"
              className={cn(iconButton, "lg:hidden")}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileMenuOpen((o) => !o)}
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-16">
          <AnimatePresence>
            {searchOpen && !isMobile && (
              <SearchBar
                isOpen={searchOpen}
                onClose={handleCloseSearch}
                isMobile={false}
              />
            )}
          </AnimatePresence>
          {isMobile && (
            <SearchBar
              isOpen={searchOpen}
              onClose={handleCloseSearch}
              isMobile={true}
            />
          )}
        </div>
      </nav>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 z-[390] bg-[var(--color-overlay)] lg:hidden"
              onClick={closeMobile}
              aria-hidden
            />
            <motion.div
              id="mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="fixed right-0 top-0 z-[400] flex h-full w-full max-w-[420px] flex-col border-l border-border bg-background lg:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4 sm:px-6">
                <Link
                  href="/"
                  onClick={closeMobile}
                  className="font-display text-[1.625rem] font-semibold leading-none text-foreground"
                >
                  {storeName}
                </Link>
                <button
                  type="button"
                  className={iconButton}
                  aria-label="Close menu"
                  onClick={closeMobile}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6">
                <ul className="divide-y divide-border border-y border-border">
                  {NAV_LINKS.map((link) => (
                    <li key={link.to}>
                      <Link
                        href={link.to}
                        onClick={closeMobile}
                        className={cn(
                          "flex items-center justify-between py-4 font-display text-[1.75rem] leading-none",
                          link.highlight ? "text-primary" : "text-foreground",
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-1 text-[1.0625rem]">
                  <Link
                    href="/search"
                    onClick={closeMobile}
                    className="flex items-center gap-2.5 py-2.5 text-foreground"
                  >
                    <Search className="h-4 w-4 text-muted-foreground" />
                    Search
                  </Link>
                  <Link
                    href="/wishlist"
                    onClick={closeMobile}
                    className="flex items-center gap-2.5 py-2.5 text-foreground"
                  >
                    <Heart className="h-4 w-4 text-muted-foreground" />
                    Saved
                    {favoriteCount > 0 && (
                      <span className="tabular-nums text-muted-foreground">
                        ({favoriteCount})
                      </span>
                    )}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                      closeMobile();
                    }}
                    className="flex items-center gap-2.5 py-2.5 text-left text-foreground"
                    aria-label="Toggle theme"
                  >
                    {isDark ? (
                      <Sun className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Moon className="h-4 w-4 text-muted-foreground" />
                    )}
                    {isDark ? "Light mode" : "Dark mode"}
                  </button>
                </div>

                <div className="mt-8 border-t border-border pt-6">
                  {isAuthenticated && user ? (
                    <>
                      <p className="truncate text-sm text-muted-foreground">
                        {user.email}
                      </p>
                      <ul className="mt-3 space-y-1 text-[1.0625rem]">
                        {[
                          { to: "/profile", label: "Profile", icon: User },
                          { to: "/orders", label: "My orders", icon: Package },
                          {
                            to: "/account-settings",
                            label: "Settings",
                            icon: Settings,
                          },
                        ].map(({ to, label, icon: Icon }) => (
                          <li key={to}>
                            <Link
                              href={to}
                              onClick={closeMobile}
                              className="flex items-center gap-2.5 py-2.5 text-foreground"
                            >
                              <Icon className="h-4 w-4 text-muted-foreground" />
                              {label}
                            </Link>
                          </li>
                        ))}
                        <li>
                          <button
                            type="button"
                            onClick={() => {
                              handleLogout();
                              closeMobile();
                            }}
                            className="flex items-center gap-2.5 py-2.5 text-destructive"
                          >
                            <LogOut className="h-4 w-4" />
                            Sign out
                          </button>
                        </li>
                      </ul>
                    </>
                  ) : (
                    <div className="grid gap-3">
                      <button
                        type="button"
                        className="h-12 rounded-md bg-primary text-[0.9375rem] font-semibold text-primary-foreground transition-colors duration-[var(--dur-short)] hover:bg-primary/90"
                        onClick={() => {
                          navigate("/auth?tab=signup");
                          closeMobile();
                        }}
                      >
                        Create account
                      </button>
                      <button
                        type="button"
                        className="h-12 rounded-md border border-border text-[0.9375rem] text-foreground transition-colors duration-[var(--dur-short)] hover:bg-muted"
                        onClick={() => {
                          navigate("/auth");
                          closeMobile();
                        }}
                      >
                        Sign in
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-border px-4 py-4 sm:px-6">
                <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  {FOOT_LINKS.map((l) => (
                    <li key={l.to}>
                      <Link
                        href={l.to}
                        onClick={closeMobile}
                        className="hover:text-foreground"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
