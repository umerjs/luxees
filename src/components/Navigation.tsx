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
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "./ui/button";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/hooks/useCart";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { SearchBar } from "./SearchBar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { useStoreSettings } from "@/contexts/StoreSettingsContext";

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
      to={link.to}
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
        className={`absolute -bottom-0.5 left-0 h-[1.5px] bg-gradient-to-r from-primary to-accent transition-all duration-300 ease-out ${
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
        <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-500 text-white">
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
      to={to}
      onClick={onClick}
      className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-[15px] font-medium transition-all duration-200 active:scale-[0.98] ${
        highlight
          ? "bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-md"
          : "text-foreground hover:bg-muted/60"
      }`}
    >
      <span className="flex items-center gap-3">
        {icon && (
          <span className={highlight ? "text-primary-foreground/80" : "text-muted-foreground"}>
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
  const { toast } = useToast();
  const { cartCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);

  const { user, isAuthenticated, isLoading, signOut } = useAuth();

  /* ── Wishlist count ── */
  const fetchWishlistCount = async (userId: string) => {
    try {
      const { count } = await supabase
        .from("favorites")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId);
      setWishlistCount(count || 0);
    } catch (error) {
      console.error("Error fetching wishlist count:", error);
    }
  };

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const initializeWishlist = async () => {
      if (isAuthenticated && user) {
        await fetchWishlistCount(user.id);
        channel = supabase
          .channel("nav-wishlist-changes")
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "favorites",
              filter: `user_id=eq.${user.id}`,
            },
            async () => {
              await fetchWishlistCount(user.id);
            },
          )
          .subscribe();
      } else {
        setWishlistCount(0);
      }
    };

    if (!isLoading) {
      initializeWishlist();
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [isAuthenticated, user, isLoading]);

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
  }, [location.pathname]);

  const handleLogout = useCallback(async () => {
    await signOut();
    toast({
      title: "Logged out",
      description: "You have been successfully logged out",
    });
    navigate("/");
  }, [signOut, toast, navigate]);

  const handleCloseSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  const closeMobile = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  /* ── Navigation links ── */
  const navLinks: NavLink[] = useMemo(
    () => [
      { to: "/", label: "Home" },
      { to: "/products?category=men", label: "Men" },
      { to: "/products?category=women", label: "Women" },
      { to: "/sale", label: "Sale", highlight: true },
      { to: "/products?category=accessories", label: "Accessories" },
      { to: "/new-arrivals", label: "New Arrivals", badge: "New" },
    ],
    [],
  );

  const isLinkActive = useCallback(
    (to: string) => {
      if (to === "/") return location.pathname === "/";
      return location.pathname.startsWith(to.split("?")[0]);
    },
    [location.pathname],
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
            <Link to="/" className="relative group flex-shrink-0" id="nav-logo">
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2"
              >
                <Sparkles className="h-5 w-5 text-primary relative z-10 transition-transform duration-300 group-hover:rotate-12" />
                <span className="text-xl lg:text-2xl font-bold tracking-tight relative z-10">
                  <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                    {settings.store_name}
                  </span>
                </span>
              </motion.div>
            </Link>

            {/* ── Desktop Nav Links (center) ── */}
            <div className="hidden lg:flex items-center gap-7 absolute left-1/2 -translate-x-1/2">
              {navLinks.map((link, index) => (
                <NavItem
                  key={link.to + link.label}
                  link={link}
                  isActive={isLinkActive(link.to)}
                  index={index}
                />
              ))}
            </div>

            {/* ── Right Side Actions ── */}
            <div className="flex items-center gap-1 lg:gap-1.5">
              {/* Search */}
              <IconAction
                ariaLabel={searchOpen ? "Close search" : "Open search"}
                onClick={() => setSearchOpen(!searchOpen)}
                className="hidden md:flex"
              >
                {searchOpen ? (
                  <X className="h-[18px] w-[18px]" />
                ) : (
                  <Search className="h-[18px] w-[18px]" />
                )}
              </IconAction>

              {/* Wishlist */}
              <Link to="/wishlist" className="hidden sm:block">
                <IconAction ariaLabel="Wishlist" badge={wishlistCount}>
                  <Heart className="h-[18px] w-[18px]" />
                </IconAction>
              </Link>

              {/* Cart */}
              <Link to="/cart">
                <IconAction ariaLabel="Shopping cart" badge={cartCount}>
                  <ShoppingCart className="h-[18px] w-[18px]" />
                </IconAction>
              </Link>

              {/* User / Auth */}
              {isAuthenticated && user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div>
                      <IconAction ariaLabel="User menu" className="hidden md:flex">
                        <User className="h-[18px] w-[18px]" />
                      </IconAction>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56 bg-background/95 backdrop-blur-xl border border-border/60 shadow-lg rounded-xl p-1"
                  >
                    <div className="px-3 py-2.5 mb-1">
                      <p className="text-xs text-muted-foreground">Signed in as</p>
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
                <div className="hidden md:flex items-center gap-2 ml-1">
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

          {/* ── Search Bar Expansion ── */}
          <AnimatePresence>
            {searchOpen && (
              <SearchBar isOpen={searchOpen} onClose={handleCloseSearch} />
            )}
          </AnimatePresence>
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
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              onClick={closeMobile}
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="fixed top-0 right-0 z-50 h-full w-[85vw] max-w-[380px] bg-background/95 backdrop-blur-2xl border-l border-border/40 shadow-2xl lg:hidden overflow-hidden"
            >
              <div className="flex flex-col h-full">
                {/* Drawer Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
                  <Link
                    to="/"
                    onClick={closeMobile}
                    className="flex items-center gap-2"
                  >
                    <Sparkles className="h-5 w-5 text-primary" />
                    <span className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                      {settings.store_name}
                    </span>
                  </Link>
                  <IconAction ariaLabel="Close menu" onClick={closeMobile}>
                    <X className="h-5 w-5" />
                  </IconAction>
                </div>

                {/* Drawer Body — Scrollable */}
                <div className="flex-1 overflow-y-auto overscroll-contain py-4 px-3 space-y-6">
                  {/* Quick Actions */}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground px-4 mb-2">
                      Quick Actions
                    </p>
                    <div className="grid grid-cols-2 gap-2 px-1">
                      <Link
                        to="/search"
                        onClick={closeMobile}
                        className="flex items-center gap-2.5 p-3 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors active:scale-[0.97]"
                      >
                        <Search className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">Search</span>
                      </Link>
                      <Link
                        to="/wishlist"
                        onClick={closeMobile}
                        className="flex items-center gap-2.5 p-3 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors relative active:scale-[0.97]"
                      >
                        <Heart className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">Wishlist</span>
                        {wishlistCount > 0 && (
                          <span className="absolute top-1.5 right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground px-1">
                            {wishlistCount}
                          </span>
                        )}
                      </Link>
                    </div>
                  </div>

                  {/* Shop Links */}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground px-4 mb-2">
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
                  <div className="border-t border-border/30 pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground px-4 mb-2">
                      Account
                    </p>
                    {isAuthenticated && user ? (
                      <div className="space-y-0.5">
                        <div className="mx-1 mb-2 p-3 rounded-xl bg-muted/40">
                          <p className="text-[11px] text-muted-foreground">
                            Signed in as
                          </p>
                          <p className="text-sm font-medium truncate mt-0.5">
                            {user.email}
                          </p>
                        </div>
                        <MobileLink
                          to="/profile"
                          label="Profile"
                          icon={<User className="h-4 w-4" />}
                          onClick={closeMobile}
                          delay={0.05}
                        />
                        <MobileLink
                          to="/orders"
                          label="Orders"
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
                          initial={{ opacity: 0, x: -24 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2, duration: 0.3 }}
                        >
                          <button
                            onClick={() => {
                              handleLogout();
                              closeMobile();
                            }}
                            className="flex items-center gap-3 w-full px-4 py-3.5 rounded-xl text-[15px] font-medium text-destructive hover:bg-destructive/10 transition-colors active:scale-[0.98]"
                          >
                            <LogOut className="h-4 w-4" />
                            Logout
                          </button>
                        </motion.div>
                      </div>
                    ) : (
                      <div className="space-y-2 px-1">
                        <Button
                          variant="outline"
                          className="w-full h-12 text-[15px] font-medium rounded-xl border border-border/60"
                          onClick={() => {
                            navigate("/auth");
                            closeMobile();
                          }}
                        >
                          <User className="mr-2 h-4 w-4" />
                          Sign In
                        </Button>
                        <Button
                          className="w-full h-12 text-[15px] font-medium rounded-xl bg-foreground text-background hover:bg-foreground/90 shadow-sm"
                          onClick={() => {
                            navigate("/auth?tab=signup");
                            closeMobile();
                          }}
                        >
                          <Sparkles className="mr-2 h-4 w-4" />
                          Create Account
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Drawer Footer */}
                <div className="border-t border-border/30 px-5 py-4">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
                    <Link
                      to="/about"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      About
                    </Link>
                    <Link
                      to="/contact"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      Contact
                    </Link>
                    <Link
                      to="/shipping"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      Shipping
                    </Link>
                    <Link
                      to="/faq"
                      onClick={closeMobile}
                      className="hover:text-foreground transition-colors"
                    >
                      FAQ
                    </Link>
                    <Link
                      to="/returns"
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
