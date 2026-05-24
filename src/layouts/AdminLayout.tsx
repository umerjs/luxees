import { useState, useEffect, ReactNode, useCallback, memo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  BarChart3,
  Settings,
  Menu,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  Shield,
  Moon,
  Sun,
  Briefcase,
  Mail,
  FileText,
  MessageSquare,
  Star,
  HelpCircle,
  PenTool,
  Percent,
  Zap,
  Image as LucideImage,
  UserCheck,
  RotateCcw,
  ShoppingBag,
  Warehouse,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { logger } from "@/lib/logger";
import { AdminCommandPalette } from "@/components/admin/AdminCommandPalette";
import ErrorBoundary from "@/components/ErrorBoundary";

interface AdminLayoutProps {
  children: ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  badge?: number | string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const SIDEBAR_COLLAPSED_KEY = "admin_sidebar_collapsed";

interface SidebarContentProps {
  collapsed: boolean;
  isMobile?: boolean;
  adminEmail: string;
  navGroups: NavGroup[];
  isActive: (path: string) => boolean;
  toggleGroup: (label: string) => void;
  openGroups: Record<string, boolean>;
  toggleDarkMode: () => void;
  isDark: boolean;
  handleLogout: () => Promise<void>;
  navigate: (path: string) => void;
  getInitials: (email: string) => string;
  onNavClick?: () => void;
}

const SidebarBody = memo(function SidebarBody({
  collapsed,
  isMobile = false,
  adminEmail,
  navGroups,
  isActive,
  toggleGroup,
  openGroups,
  toggleDarkMode,
  isDark,
  handleLogout,
  navigate,
  getInitials,
  onNavClick,
}: SidebarContentProps) {
  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-5 border-b border-border bg-card z-20 sticky top-0",
          collapsed && !isMobile && "justify-center px-2"
        )}
      >
        <Link to="/admin" className="flex items-center gap-3" onClick={onNavClick}>
          <div className="p-2 rounded-xl bg-primary shadow-lg shadow-primary/20 shrink-0">
            <Shield className="h-5 w-5 text-primary-foreground" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-bold text-lg text-primary truncate">
                Luxee Admin
              </div>
              <div className="text-[10px] text-muted-foreground -mt-0.5">
                Control Panel
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Command palette */}
      {(!collapsed || isMobile) && (
        <div className="px-3 py-3 border-b border-border bg-card z-10 sticky top-[73px]">
          <AdminCommandPalette />
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-3 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
        {navGroups.map((group) => {
          const hasActiveChild = group.items.some((item) => isActive(item.to));
          const isOpen = openGroups[group.label] ?? hasActiveChild;

          if (collapsed && !isMobile) {
            return (
              <div
                key={group.label}
                className="space-y-1 pt-2 border-t border-border/30 first:border-0 first:pt-0"
              >
                {group.items.map((item) => (
                  <Tooltip key={item.to} delayDuration={0}>
                    <TooltipTrigger asChild>
                      <Link
                        to={item.to}
                        onClick={onNavClick}
                        className={cn(
                          "flex items-center justify-center p-2 rounded-xl transition-colors relative",
                          isActive(item.to)
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <item.icon className="h-5 w-5" />
                        {item.badge !== undefined &&
                          Number(item.badge) > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-destructive" />
                          )}
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="flex items-center gap-2"
                    >
                      {item.label}
                      {item.badge !== undefined && Number(item.badge) > 0 && (
                        <Badge variant="destructive" className="h-4 px-1 text-[9px]">
                          {item.badge}
                        </Badge>
                      )}
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            );
          }

          return (
            <div key={group.label} className="space-y-0.5">
              <button
                onClick={() => toggleGroup(group.label)}
                className="flex items-center justify-between w-full px-2 py-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-widest hover:text-foreground transition-colors group"
              >
                <span>{group.label}</span>
                <ChevronRight
                  className={cn(
                    "h-3 w-3 transition-transform duration-150 opacity-50 group-hover:opacity-100",
                    isOpen && "rotate-90"
                  )}
                />
              </button>

              {isOpen && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isActive(item.to);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onNavClick}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ml-1",
                          active
                            ? "bg-primary/10 text-primary border border-primary/10"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted border border-transparent"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active && "text-primary"
                          )}
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge !== undefined && Number(item.badge) > 0 && (
                          <Badge variant="destructive" className="h-5 min-w-[20px] px-1.5 text-[10px] font-bold">
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer — no dropdown */}
      <div className="mt-auto border-t border-border p-3 space-y-2">
        <Link to="/" onClick={onNavClick} className="block">
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "w-full justify-start gap-2 text-muted-foreground hover:text-foreground",
              collapsed && !isMobile && "justify-center px-2"
            )}
          >
            <Sparkles className="h-4 w-4" />
            {(!collapsed || isMobile) && <span>View Store</span>}
          </Button>
        </Link>

        <Button
          variant="ghost"
          size="sm"
          onClick={toggleDarkMode}
          className={cn(
            "w-full justify-start gap-2 text-muted-foreground hover:text-foreground",
            collapsed && !isMobile && "justify-center px-2"
          )}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {(!collapsed || isMobile) && (
            <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
          )}
        </Button>

        <Separator className="my-2" />

        {/* User info — direct display, no dropdown */}
        <div
          className={cn(
            "flex items-center gap-3 px-2 py-2",
            collapsed && !isMobile && "justify-center"
          )}
        >
          <Avatar className="h-9 w-9 border-2 border-primary/30 shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
              {getInitials(adminEmail)}
            </AvatarFallback>
          </Avatar>
          {(!collapsed || isMobile) && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-foreground">Admin</p>
              <p className="text-xs text-muted-foreground truncate">
                {adminEmail}
              </p>
            </div>
          )}
        </div>

        {/* Direct action buttons */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onNavClick?.();
            navigate("/admin/account-settings");
          }}
          className={cn(
            "w-full justify-start gap-2 text-muted-foreground hover:text-foreground",
            collapsed && !isMobile && "justify-center px-2"
          )}
        >
          <Settings className="h-4 w-4" />
          {(!collapsed || isMobile) && <span>Account Settings</span>}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className={cn(
            "w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10",
            collapsed && !isMobile && "justify-center px-2"
          )}
        >
          <LogOut className="h-4 w-4" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </Button>
      </div>
    </div>
  );
});

export default function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => {
    const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return saved === "true";
  });

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Dashboard: true,
    Catalog: true,
    Orders: true,
    People: false,
    Marketing: false,
    Content: false,
    Settings: false,
  });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );

  const { data: activeOrdersCount = 0 } = useQuery({
    queryKey: ["admin-active-orders-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .in("status", ["pending", "processing", "shipped"]);
      if (error) throw error;
      return count || 0;
    },
    refetchInterval: 30000,
    staleTime: 15000,
  });

  useEffect(() => {
    const getAdminEmail = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setAdminEmail(user.email || "");
    };
    getAdminEmail();
  }, []);

  useEffect(() => {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed.toString());
  }, [collapsed]);

  // Close mobile menu on route change
  useEffect(() => {
    if (mobileOpen) {
      setMobileOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const toggleGroup = useCallback((label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    const html = document.documentElement;
    if (html.classList.contains("dark")) {
      html.classList.remove("dark");
      setIsDark(false);
    } else {
      html.classList.add("dark");
      setIsDark(true);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      navigate("/admin/auth");
    } catch (error) {
      logger.error("Logout failed", error);
    }
  }, [navigate]);

  const isActive = useCallback(
    (path: string) => {
      if (path === "/admin") {
        return (
          location.pathname === "/admin" ||
          location.pathname === "/admin/dashboard"
        );
      }
      return location.pathname.startsWith(path);
    },
    [location.pathname]
  );

  const getInitials = useCallback(
    (email: string) => email.slice(0, 2).toUpperCase(),
    []
  );

  const navGroups: NavGroup[] = [
    {
      label: "Dashboard",
      items: [
        { to: "/admin", label: "Overview", icon: LayoutDashboard },
        { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      ],
    },
    {
      label: "Catalog",
      items: [
        { to: "/admin/products", label: "Products", icon: Package },
        { to: "/admin/inventory", label: "Inventory", icon: Warehouse },
        { to: "/admin/categories", label: "Categories", icon: Tag },
      ],
    },
    {
      label: "Orders",
      items: [
        {
          to: "/admin/orders",
          label: "Orders",
          icon: ShoppingCart,
          badge: activeOrdersCount,
        },
        { to: "/admin/returns", label: "Returns", icon: RotateCcw },
        {
          to: "/admin/abandoned-carts",
          label: "Abandoned Carts",
          icon: ShoppingBag,
        },
      ],
    },
    {
      label: "People",
      items: [
        { to: "/admin/users", label: "Customers", icon: Users },
        { to: "/admin/employees", label: "Employees", icon: UserCheck },
        {
          to: "/admin/job-postings",
          label: "Job Postings",
          icon: Briefcase,
        },
        {
          to: "/admin/job-applications",
          label: "Applications",
          icon: FileText,
        },
      ],
    },
    {
      label: "Marketing",
      items: [
        {
          to: "/admin/discount-codes",
          label: "Promo Codes",
          icon: Percent,
        },
        { to: "/admin/sale", label: "Sale Config", icon: Zap },
        { to: "/admin/emails", label: "Email Marketing", icon: Mail },
        {
          to: "/admin/email-templates",
          label: "Templates",
          icon: FileText,
        },
        {
          to: "/admin/advertisements",
          label: "Advertisements",
          icon: LucideImage,
        },
      ],
    },
    {
      label: "Content",
      items: [
        { to: "/admin/blog", label: "Blog Posts", icon: PenTool },
        { to: "/admin/faq", label: "FAQ", icon: HelpCircle },
        { to: "/admin/reviews", label: "Reviews", icon: Star },
        { to: "/admin/messages", label: "Messages", icon: MessageSquare },
      ],
    },
    {
      label: "Settings",
      items: [
        {
          to: "/admin/account-settings",
          label: "Account Settings",
          icon: Settings,
        },
      ],
    },
  ];

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const sidebarProps: SidebarContentProps = {
    collapsed,
    adminEmail,
    navGroups,
    isActive,
    toggleGroup,
    openGroups,
    toggleDarkMode,
    isDark,
    handleLogout,
    navigate,
    getInitials,
    onNavClick: closeMobile,
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen bg-card border-r border-border transition-[width] duration-200 hidden lg:block",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <SidebarBody {...sidebarProps} />

        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle Sidebar"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 h-6 w-6 rounded-full border bg-background shadow-md hover:bg-muted"
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-3 w-3" />
          )}
        </Button>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-card border-b border-border flex items-center justify-between px-4">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open Mobile Menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SidebarBody {...sidebarProps} isMobile />
          </SheetContent>
        </Sheet>

        <Link to="/admin" className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary">
            <Shield className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg text-primary">
            Luxee Admin
          </span>
        </Link>

        <Button variant="ghost" size="icon" onClick={toggleDarkMode} aria-label="Toggle Dark Mode">
          {isDark ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "transition-[padding] duration-200",
          "lg:pl-64",
          collapsed && "lg:pl-[72px]",
          "pt-14 lg:pt-0"
        )}
      >
        <div className="min-h-screen">
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
