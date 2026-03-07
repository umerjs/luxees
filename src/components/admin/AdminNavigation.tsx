import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Menu, LogOut, X, Settings, Shield, LayoutDashboard, Sparkles,
  Package, ShoppingCart, Users, Tag, RotateCcw, Percent, ShoppingBag,
  Star, Briefcase, FileText, UserCheck, BarChart3, Bell, RefreshCw, Zap, Image as LucideImage, Mail,
  Book, HelpCircle, MessageSquare, ChevronDown
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { logger } from "@/lib/logger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

import { AdminCommandPalette } from "./AdminCommandPalette";

export function AdminNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);

  useEffect(() => {
    const getAdminData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setAdminEmail(user.email || "");

      const { count } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      setPendingOrders(count || 0);
    };
    getAdminData();

    const channel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, async () => {
        const { count } = await supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending");
        setPendingOrders(count || 0);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    if (menuOpen) {
      const timer = setTimeout(() => setMenuOpen(false), 0);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, menuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/admin/auth");
    } catch (error) {
      logger.error("Logout failed", error);
    }
  };

  const navGroups = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      items: [
        { to: "/admin", label: "Overview", icon: LayoutDashboard },
        { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      ],
    },
    {
      label: "Catalog",
      icon: Package,
      items: [
        { to: "/admin/products", label: "Products", icon: Package },
        { to: "/admin/categories", label: "Categories", icon: Tag },
      ],
    },
    {
      label: "Orders",
      icon: ShoppingCart,
      items: [
        { to: "/admin/orders", label: "Orders", icon: ShoppingCart, badge: pendingOrders },
        { to: "/admin/returns", label: "Returns", icon: RotateCcw },
        { to: "/admin/abandoned-carts", label: "Abandoned Carts", icon: ShoppingBag },
      ],
    },
    {
      label: "People",
      icon: Users,
      items: [
        { to: "/admin/users", label: "Customers", icon: Users },
        { to: "/admin/employees", label: "Employees", icon: UserCheck },
        { to: "/admin/job-postings", label: "Job Postings", icon: Briefcase },
        { to: "/admin/job-applications", label: "Applications", icon: FileText },
      ],
    },
    {
      label: "Marketing",
      icon: Sparkles,
      items: [
        { to: "/admin/discount-codes", label: "Promo Codes", icon: Percent },
        { to: "/admin/emails", label: "Email Marketing", icon: Mail },
        { to: "/admin/email-templates", label: "Templates", icon: FileText },
        { to: "/admin/advertisements", label: "Advertisements", icon: LucideImage },
      ],
    },
    {
      label: "Content",
      icon: Book,
      items: [
        { to: "/admin/blog", label: "Blog Posts", icon: Book },
        { to: "/admin/faq", label: "FAQ", icon: HelpCircle },
        { to: "/admin/reviews", label: "Reviews", icon: Star },
        { to: "/admin/messages", label: "Messages", icon: MessageSquare },
      ],
    },
    {
      label: "Settings",
      icon: Settings,
      items: [
        { to: "/admin/sale", label: "Sale Config", icon: Zap },
        { to: "/admin/account-settings", label: "Account Settings", icon: Settings },
      ],
    },
  ];

  const getInitials = (email: string) => email.slice(0, 2).toUpperCase();

  const isActive = (path: string) => location.pathname === path;

  // Mobile nav group renderer
  const renderGroupItems = (items: typeof navGroups[0]["items"]) => items.map((link) => {
    const LinkIcon = link.icon;
    const active = isActive(link.to);
    return (
      <Link
        key={link.to}
        to={link.to}
        onClick={() => setMenuOpen(false)}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-all",
          active
            ? "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        {LinkIcon && <LinkIcon className="h-4 w-4" />}
        {link.label}
        {link.badge !== undefined && link.badge > 0 && (
          <Badge className="ml-2 h-5 px-1.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white border-0 text-[10px] font-bold">
            {link.badge > 99 ? '99+' : link.badge}
          </Badge>
        )}
        {active && (
          <Badge className="ml-auto bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 text-xs">
            Active
          </Badge>
        )}
      </Link>
    );
  });

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={`sticky top-0 z-50 transition-all duration-300 ${scrolled
        ? "bg-card/95 backdrop-blur-xl border-b border-border shadow-lg"
        : "bg-card/80 backdrop-blur-md border-b border-border/50"
        }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo + Command Palette */}
          <div className="flex items-center gap-8">
            {/* Your existing logo motion div */}
            <Link to="/admin" className="relative group">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2"
              >
                <motion.div
                  animate={{
                    boxShadow: [
                      "0 0 0 0 rgba(59, 130, 246, 0)",
                      "0 0 20px 5px rgba(59, 130, 246, 0.3)",
                      "0 0 0 0 rgba(59, 130, 246, 0)",
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="p-2 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600"
                >
                  <Shield className="h-5 w-5 text-white" />
                </motion.div>
                <div>
                  <div className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    Thread Admin
                  </div>
                  <div className="text-[10px] text-muted-foreground -mt-1">Control Panel</div>
                </div>
              </motion.div>
            </Link>

            <AdminCommandPalette />
          </div>

          {/* Desktop Horizontal Navigation */}
          <div className="hidden xl:flex flex-1 justify-center items-center gap-1.5 px-4">
            {navGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <DropdownMenu key={group.label}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex items-center gap-2 font-medium hover:bg-muted/50 transition-colors h-9 px-3"
                    >
                      {GroupIcon && <GroupIcon className="h-4 w-4" />}
                      <span className="hidden 2xl:inline-block leading-none">{group.label}</span>
                      {group.items.some(i => i.badge) && (
                        <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      )}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56 bg-card/95 backdrop-blur-xl border-border/50">
                    <DropdownMenuLabel className="font-semibold text-xs text-muted-foreground uppercase">{group.label}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {group.items.map((link) => {
                      const LinkIcon = link.icon;
                      const active = isActive(link.to);
                      return (
                        <DropdownMenuItem key={link.to} asChild>
                          <Link
                            to={link.to}
                            className={cn(
                              "cursor-pointer w-full flex items-center transition-colors",
                              active && "bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-foreground font-semibold"
                            )}
                          >
                            {LinkIcon && <LinkIcon className="h-4 w-4 mr-2 text-muted-foreground" />}
                            <span className="flex-1">{link.label}</span>
                            {link.badge !== undefined && link.badge > 0 && (
                              <Badge className="ml-2 bg-gradient-to-r from-rose-500 to-pink-500 text-white border-0 text-[10px] h-4 px-1.5 py-0 flex items-center justify-center min-w-4">
                                {link.badge > 99 ? '99+' : link.badge}
                              </Badge>
                            )}
                          </Link>
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            })}
          </div>

          {/* Right side: View Store + Profile + Mobile Toggle */}
          <div className="flex items-center gap-3">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link to="/">
                <Button
                  variant="outline"
                  size="sm"
                  className="hidden sm:flex relative overflow-hidden group border-border/50"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <Sparkles className="mr-2 h-4 w-4 relative z-10" />
                  <span className="relative z-10">View Store</span>
                </Button>
              </Link>
            </motion.div>

            {/* Profile Dropdown (unchanged) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0">
                    <Avatar className="h-10 w-10 border-2 border-transparent bg-gradient-to-br from-blue-500 to-purple-600 p-[2px]">
                      <AvatarFallback className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 text-blue-600 dark:text-blue-400 font-semibold">
                        {getInitials(adminEmail)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-background animate-pulse" />
                  </Button>
                </motion.div>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-64 bg-card/95 backdrop-blur-xl border-border/50" align="end">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0">
                        Admin
                      </Badge>
                    </div>
                    <p className="text-sm font-medium leading-none">Admin Account</p>
                    <p className="text-xs leading-none text-muted-foreground truncate">
                      {adminEmail}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/admin/account-settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Account Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-destructive cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="ghost"
              size="icon"
              className="xl:hidden rounded-full"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu - Now with groups */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="xl:hidden overflow-hidden border-t border-border/50"
            >
              <div className="py-4 px-2 space-y-4 max-h-[60vh] overflow-y-auto">
                {navGroups.map((group) => {
                  const GroupIcon = group.icon;
                  return (
                    <div key={group.label} className="space-y-1">
                      <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground">
                        {GroupIcon && <GroupIcon className="h-4 w-4" />}
                        {group.label}
                      </div>
                      {renderGroupItems(group.items)}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}