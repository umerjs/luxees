"use client";

import {
  ShoppingCart,
  User,
  Menu,
  Search,
  X,
  Heart,
  LogOut,
  Sparkles,
  ChevronRight,
  Settings,
  Package,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/app/providers/CartContext";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/app/providers/AuthContext";
import { useTheme } from "@/app/providers/ThemeContext";
import { ThemeToggle } from "./ThemeToggle";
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

/* ─────────────────────────── Navigation Links Config ──────────────────────── */

interface NavLink {
  to: string;
  label: string;
  highlight?: boolean;
  badge?: string;
}

/* ─────────────────────────── Animated Underline Link ──────────────────────── */

const NavItem = ({
  link,
  isActive,
  index,
}: {
  link: NavLink;
  isActive: boolean;
  index: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: -12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.08 * index, duration: 0.4, ease: "easeOut" }}
  >
    <Link
      href={link.to}
      className={`relative text-[13px] font-medium uppercase tracking-[0.08em] transition-colors duration-300 py-2 group ${
        link.highlight
          ? "text-primary font-semibold"
          : isActive
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {link.label}

      {/* Animated underline */}
      <span
        className={`absolute -bottom-0.5 left-0 h-[1.5px] bg-linear-to-r from-primary to-accent transition-all duration-300 ease-out ${
          isActive ? "w-full" : "w-0 group-hover:w-full"
        }`}
      />

      {/* Sale ping dot */}
      {link.highlight && (
        <span className="absolute -top-1 -right-3 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
        </span>
      )}

      {/* Badge */}
      {link.badge && (
        <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-primary/15 text-primary border border-primary/20">
          {link.badge}
        </span>
      )}
    </Link>
  </motion.div>
);

/* ─────────────────────────── Icon Button ──────────────────────────────────── */

const IconAction = ({
  children,
  onClick,
  ariaLabel,
  badge,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  ariaLabel: string;
  badge?: number;
  className?: string;
}) => (
  <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}>
    <Button
      variant="ghost"
      size="icon"
      className={`relative rounded-full h-10 w-10 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-200 ${className}`}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {children}
      <AnimatePresence>
        {badge !== undefined && badge > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground shadow-sm px-1"
          >
            {badge > 99 ? "99+" : badge}
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  </motion.div>
);

/* ─────────────────────────── Mobile Drawer Link ──────────────────────────── */

const MobileLink = ({
  to,
  label,
  icon,
  highlight,
  badge,
  onClick,
  delay = 0,
}: {
  to: string;
  label: string;
  icon?: React.ReactNode;
  highlight?: boolean;
  badge?: string;
  onClick: () => void;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, x: -24 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay, duration: 0.3, ease: "easeOut" }}
  >
    <Link
      href={to}
      onClick={onClick}
      className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-[15px] font-medium transition-all duration-200 active:scale-[0.98] ${
        highlight
          ? "bg-linear-to-r from-primary to-accent text-primary-foreground shadow-md"
          : "text-foreground hover:bg-muted/60"
      }`}
    >
      <span className="flex items-center gap-3">
        {icon && (
          <span
            className={
              highlight ? "text-primary-foreground/80" : "text-muted-foreground"
            }
          >
            {icon}
          </span>
        )}
        {label}
        {badge && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-600">
            {badge}
          </span>
        )}
      </span>
      <ChevronRight
        className={`h-4 w-4 ${highlight ? "text-primary-foreground/60" : "text-muted-foreground/40"}`}
      />
    </Link>
  </motion.div>
);

/* ═══════════════════════════ Main Navigation ═══════════════════════════════ */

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
  const navRef = useRef<HTMLElement>(null);

  const { user, isAuthenticated, isLoading, signOut } = useAuth();
  const { toggleTheme } = useTheme();
  const isMobile = useIsMobile();

  /* ── Scroll detection ── */
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 10;
      if (isScrolled !== scrolled) {
        setScrolled(isScrolled);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [scrolled]);

  /* ── Lock body scroll when mobile menu is open ── */
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  /* ── Close mobile menu on route change ── */
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = useCallback(async () => {
    await signOut();
    toast("Logged out", {
      description: "You have been successfully logged out",
    });
    navigate("/");
  }, [signOut, navigate]);

  const handleCloseSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  /* ── Navigation links ── */
  const navLinks: NavLink[] = useMemo(
    () => [
      { to: "/products", label: "Products" },
      { to: "/products?category=men", label: "Men" },
      { to: "/products?category=women", label: "Women" },
      { to: "/sale", label: "Sale", highlight: true },
      { to: "/new-arrivals", label: "New Arrivals" },
    ],
    [],
  );

  const isLinkActive = useCallback(
    (to: string) => {
      const basePath = to.split("?")[0];
      if (basePath === "/") return pathname === "/";
      if (basePath === pathname) return true;
      return pathname.startsWith(basePath + "/");
    },
    [pathname],
  );

  /* ═══════════════════════════ RENDER ═══════════════════════════════════════ */

  return (
    <>
      <motion.nav
        ref={navRef}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={`smart-nav sticky top-0 z-50 w-full transition-all duration-500 ${
          scrolled
            ? "bg-background/80 backdrop-blur-2xl border-b border-border/40 shadow-sm"
            : "bg-background/60 backdrop-blur-md border-b border-transparent"
        }`}
      >
        <div className="container mx-auto px-4 lg:px-6">
          <div className="flex h-16 lg:h-[72px] items-center justify-between">
            {/* ── Logo ── */}
            <Link
              href="/"
              className="relative group shrink-0"
              id="nav-logo"
            >
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2"
              >
                <Sparkles className="h-5 w-5 text-primary relative z-10 transition-transform duration-300 group-hover:rotate-12" />
                <span className="text-xl lg:text-2xl font-bold tracking-tight relative z-10">
                  <span className="bg-linear-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                    {settings.store_name}
                  </span>
                </span>
              </motion.div>
            </Link>

            {/* ── Spacer ── */}
            <div className="flex-1" />

            {/* ── Desktop Nav Links (right side) ── */}
            <div className="hidden lg:flex  items-center gap-7">
              {navLinks.map((link, index) => (
                <NavItem
                  key={link.to + link.label}
                  link={link}
                  isActive={isLinkActive(link.to)}
                  index={index}
                />
              ))}
            </div>

            <div className="flex items-center gap-1 lg:gap-1.5 shrink-0">
              {/* Search */}
              <IconAction
                ariaLabel={searchOpen ? "Close search" : "Open search"}
                onClick={() => setSearchOpen(!searchOpen)}
              >
                {searchOpen ? (
                  <X className="h-[18px] w-[18px]" />
                ) : (
                  <Search className="h-[18px] w-[18px]" />
                )}
              </IconAction>

              {/* Theme Toggle */}
              <div className="hidden md:block">
                <ThemeToggle />
              </div>

              {/* Wishlist */}
              <Link href="/wishlist" className="hidden sm:block">
                <IconAction ariaLabel="Wishlist" badge={favoriteCount}>
                  <Heart className="h-[18px] w-[18px]" />
                </IconAction>
              </Link>

              {/* Cart */}
              <Link href="/cart">
                <IconAction ariaLabel="Shopping cart" badge={cartCount}>
                  <ShoppingCart className="h-[18px] w-[18px]" />
                </IconAction>
              </Link>

              {/* User / Auth */}
              {isAuthenticated && user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div>
                      <IconAction
                        ariaLabel="User menu"
                        className="hidden md:flex"
                      >
                        <User className="h-[18px] w-[18px]" />
                      </IconAction>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56 bg-background/95 backdrop-blur-xl border border-border/60 shadow-lg rounded-xl p-1"
                  >
                    <div className="px-3 py-2.5 mb-1">
                      <p className="text-xs text-muted-foreground">
                        Signed in as
                      </p>
                      <p className="text-sm font-medium truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>
                    <DropdownMenuSeparator className="bg-border/40" />
                    <DropdownMenuItem
                      onClick={() => navigate("/profile")}
                      className="cursor-pointer rounded-lg py-2.5 px-3 focus:bg-muted/60"
                    >
                      <User className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/orders")}
                      className="cursor-pointer rounded-lg py-2.5 px-3 focus:bg-muted/60"
                    >
                      <Package className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Orders
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/wishlist")}
                      className="cursor-pointer rounded-lg py-2.5 px-3 focus:bg-muted/60"
                    >
                      <Heart className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Wishlist
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/account-settings")}
                      className="cursor-pointer rounded-lg py-2.5 px-3 focus:bg-muted/60"
                    >
                      <Settings className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Account Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-border/40" />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="cursor-pointer rounded-lg py-2.5 px-3 text-destructive focus:bg-destructive/10"
                    >
                      <LogOut className="mr-2.5 h-4 w-4" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <>
                  {/* Desktop lg+: text buttons */}
                  <div className="hidden lg:flex items-center gap-2 ml-1">
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors h-9 px-4"
                        onClick={() => navigate("/auth")}
                      >
                        Sign In
                      </Button>
                    </motion.div>
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Button
                        size="sm"
                        className="text-[13px] font-medium bg-foreground text-background hover:bg-foreground/90 transition-all h-9 px-5 rounded-full shadow-sm"
                        onClick={() => navigate("/auth?tab=signup")}
                      >
                        Sign Up
                      </Button>
                    </motion.div>
                  </div>
                  {/* Tablet md-lg: compact icon matches signed-in */}
                  <div className="hidden md:flex lg:hidden">
                    <IconAction
                      ariaLabel="Sign in"
                      onClick={() => navigate("/auth")}
                    >
                      <User className="h-[18px] w-[18px]" />
                    </IconAction>
                  </div>
                </>
              )}

              {/* Hamburger */}
              <IconAction
                ariaLabel={mobileMenuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden"
              >
                <AnimatePresence mode="wait">
                  {mobileMenuOpen ? (
                    <motion.div
                      key="close"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <X className="h-5 w-5" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="menu"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Menu className="h-5 w-5" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </IconAction>
            </div>
          </div>

          {/* ── Search Bar (desktop drop-down) ── */}
          <AnimatePresence>
            {searchOpen && !isMobile && (
              <SearchBar
                isOpen={searchOpen}
                onClose={handleCloseSearch}
                isMobile={false}
              />
            )}
          </AnimatePresence>

          {/* ── Search Bar (mobile full-screen overlay, rendered outside nav flow) ── */}
          {isMobile && (
            <SearchBar
              isOpen={searchOpen}
              onClose={handleCloseSearch}
              isMobile={true}
            />
          )}
        </div>
      </motion.nav>

      {/* ═══════════════════ Mobile Drawer Overlay ══════════════════════════ */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm lg:hidden"
              onClick={closeMobile}
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="fixed top-0 right-0 z-50 h-full w-full sm:w-[88vw] max-w-[420px] bg-background/98 backdrop-blur-3xl border-l border-border/20 shadow-[0_0_80px_rgba(0,0,0,0.25)] lg:hidden overflow-hidden"
            >
              <div className="flex flex-col h-full">
                {/* ── Drawer Hero Header ── */}
                <div className="relative overflow-hidden px-5 pt-5 pb-6">
                  {/* Gradient background */}
                  <div className="absolute inset-0 bg-linear-to-br from-primary/18 via-amber-500/8 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-primary/40 to-transparent" />
                  {/* Decorative orb */}
                  <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

                  <div className="relative flex items-start justify-between">
                    <div className="flex-1">
                      <Link
                        href="/"
                        onClick={closeMobile}
                        className="flex items-center gap-2.5 mb-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-linear-to-br from-primary to-amber-600 flex items-center justify-center shadow-lg shadow-primary/30">
                          <Sparkles className="h-4.5 w-4.5 text-white" />
                        </div>
                        <span className="text-xl font-black tracking-tight bg-linear-to-r from-primary via-amber-500 to-orange-500 bg-clip-text text-transparent">
                          {settings.store_name}
                        </span>
                      </Link>
                      {isAuthenticated && user ? (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-primary/30 to-amber-500/20 border border-primary/30 flex items-center justify-center shrink-0">
                            <span className="text-sm font-black text-primary uppercase">
                              {user.email?.[0] ?? "U"}
                            </span>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-widest">
                              Signed in
                            </p>
                            <p className="text-sm font-bold text-foreground truncate max-w-[180px]">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground font-medium">
                          Sign in for exclusive access
                        </p>
                      )}
                    </div>
                    <IconAction ariaLabel="Close menu" onClick={closeMobile}>
                      <X className="h-5 w-5" />
                    </IconAction>
                  </div>
                </div>

                {/* Drawer Body — Scrollable */}
                <div className="flex-1 overflow-y-auto overscroll-contain py-5 px-4 space-y-6">
                  {/* Quick Actions */}
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70 px-1 mb-3">
                      Quick Actions
                    </p>
                    <div className="grid grid-cols-3 gap-2.5">
                      <Link
                        href="/search"
                        onClick={closeMobile}
                        className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-linear-to-b from-primary/10 to-primary/5 border border-primary/15 active:scale-[0.95] transition-all"
                      >
                        <Search className="h-5 w-5 text-primary" />
                        <span className="text-[11px] font-bold text-foreground">
                          Search
                        </span>
                      </Link>
                      <button
                        onClick={() => {
                          toggleTheme();
                          closeMobile();
                        }}
                        className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-linear-to-b from-muted/80 to-muted/40 border border-border/40 active:scale-[0.95] transition-all"
                        aria-label="Toggle theme"
                      >
                        <Sparkles className="h-5 w-5 text-primary" />
                        <span className="text-[11px] font-bold text-foreground">
                          Theme
                        </span>
                      </button>
                      <Link
                        href="/wishlist"
                        onClick={closeMobile}
                        className="relative flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-linear-to-b from-rose-500/10 to-rose-500/5 border border-rose-500/15 active:scale-[0.95] transition-all"
                      >
                        <Heart className="h-5 w-5 text-rose-500" />
                        <span className="text-[11px] font-bold text-foreground">
                          Saved
                        </span>
                        {favoriteCount > 0 && (
                          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white px-1 shadow">
                            {favoriteCount}
                          </span>
                        )}
                      </Link>
                    </div>
                  </div>

                  {/* Shop Links */}
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70 px-1 mb-3">
                      Shop
                    </p>
                    <div className="space-y-0.5">
                      {navLinks.map((link, index) => (
                        <MobileLink
                          key={link.to + link.label}
                          to={link.to}
                          label={link.label}
                          highlight={link.highlight}
                          badge={link.badge}
                          onClick={closeMobile}
                          delay={0.04 * index}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Account Section */}
                  <div className="border-t border-border/20 pt-5">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/70 px-1 mb-3">
                      Account
                    </p>
                    {isAuthenticated && user ? (
                      <div className="space-y-1">
                        <MobileLink
                          to="/profile"
                          label="Profile"
                          icon={<User className="h-4 w-4" />}
                          onClick={closeMobile}
                          delay={0.05}
                        />
                        <MobileLink
                          to="/orders"
                          label="My Orders"
                          icon={<Package className="h-4 w-4" />}
                          onClick={closeMobile}
                          delay={0.1}
                        />
                        <MobileLink
                          to="/account-settings"
                          label="Settings"
                          icon={<Settings className="h-4 w-4" />}
                          onClick={closeMobile}
                          delay={0.15}
                        />
                        <motion.div
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2, duration: 0.3 }}
                        >
                          <button
                            onClick={() => {
                              handleLogout();
                              closeMobile();
                            }}
                            className="flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl text-[15px] font-bold text-destructive hover:bg-destructive/10 transition-all active:scale-[0.97] mt-2"
                          >
                            <div className="w-8 h-8 rounded-xl bg-destructive/10 flex items-center justify-center">
                              <LogOut className="h-4 w-4" />
                            </div>
                            Sign Out
                          </button>
                        </motion.div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <Button
                          variant="outline"
                          className="w-full h-13 text-[15px] font-bold rounded-2xl border-2 border-border/60"
                          onClick={() => {
                            navigate("/auth");
                            closeMobile();
                          }}
                        >
                          <User className="mr-2 h-4 w-4" />
                          Sign In
                        </Button>
                        <Button
                          className="w-full h-13 text-[15px] font-black rounded-2xl bg-linear-to-r from-primary to-amber-600 hover:from-primary/90 hover:to-amber-600/90 text-white shadow-lg shadow-primary/30 border-0"
                          onClick={() => {
                            navigate("/auth?tab=signup");
                            closeMobile();
                          }}
                        >
                          <Sparkles className="mr-2 h-4 w-4" />
                          Join Luxee
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Drawer Footer */}
                <div className="relative border-t border-border/20 px-5 py-4">
                  <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/30 to-transparent" />
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                    <Link
                      href="/about"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      About
                    </Link>
                    <Link
                      href="/contact"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      Contact
                    </Link>
                    <Link
                      href="/shipping"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      Shipping
                    </Link>
                    <Link
                      href="/faq"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      FAQ
                    </Link>
                    <Link
                      href="/returns"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      Returns
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
