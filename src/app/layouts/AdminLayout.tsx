"use client";

import { useState, useEffect, ReactNode, useCallback, memo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Separator } from "@/shared/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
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
import { supabase } from "@/shared/lib/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { logger } from "@/shared/lib/logger";
import { AdminCommandPalette } from "@/features/admin/components/AdminCommandPalette";
import ErrorBoundary from "@/app/providers/ErrorBoundary";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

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
  storeName: string;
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
  storeName,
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
    <div className="flex flex-col h-full bg-transparent">
      {/* Header */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-5 border-b border-border/50 bg-linear-to-b from-card/80 to-transparent z-20 sticky top-0 backdrop-blur-sm",
          collapsed && !isMobile && "justify-center px-2",
        )}
      >
        <Link
          href="/admin"
          className="flex items-center gap-3 group"
          onClick={onNavClick}
        >
          <div className="p-2.5 rounded-2xl bg-linear-to-br from-primary to-primary/70 shadow-lg shadow-primary/20 shrink-0 ring-1 ring-white/10 group-hover:scale-105 transition-transform duration-300">
            <Shield className="h-5 w-5 text-primary-foreground" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="font-bold text-lg bg-linear-to-r from-foreground to-foreground/70 bg-clip-text text-transparent truncate">
                {storeName} Admin
              </div>
              <div className="text-[10px] text-muted-foreground/80 -mt-0.5 font-medium tracking-wide">
                Control Panel
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* Command palette */}
      {(!collapsed || isMobile) && (
        <div className="px-3 py-3 z-10 sticky top-[85px]">
          <div className="rounded-xl shadow-sm border border-border/50 bg-muted/20 overflow-hidden backdrop-blur-sm">
            <AdminCommandPalette />
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
        {navGroups.map((group) => {
          const hasActiveChild = group.items.some((item) => isActive(item.to));
          const isOpen = openGroups[group.label] ?? hasActiveChild;

          if (collapsed && !isMobile) {
            return (
              <div
                key={group.label}
                className="space-y-2 pt-2 border-t border-border/30 first:border-0 first:pt-0"
              >
                {group.items.map((item) => (
                  <Tooltip key={item.to} delayDuration={0}>
                    <TooltipTrigger asChild>
                      <Link
                        href={item.to}
                        onClick={onNavClick}
                        className={cn(
                          "flex items-center justify-center p-1.5 rounded-xl transition-all duration-300 relative group",
                          isActive(item.to)
                            ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20"
                            : "text-muted-foreground hover:bg-muted/50 hover:text-foreground hover:shadow-sm",
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-center justify-center h-8 w-8 rounded-lg transition-colors",
                            isActive(item.to)
                              ? "bg-primary/20"
                              : "bg-background/50 group-hover:bg-background",
                          )}
                        >
                          <item.icon className="h-4 w-4" />
                        </div>
                        {item.badge !== undefined && Number(item.badge) > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-card animate-pulse" />
                        )}
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="flex items-center gap-2 rounded-lg shadow-md"
                    >
                      {item.label}
                      {item.badge !== undefined && Number(item.badge) > 0 && (
                        <Badge
                          variant="destructive"
                          className="h-4 px-1 text-[9px]"
                        >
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
            <div key={group.label} className="space-y-1">
              <button
                onClick={() => toggleGroup(group.label)}
                className="flex items-center justify-between w-full px-3 py-2 text-[11px] font-bold text-muted-foreground/60 uppercase tracking-wider hover:text-foreground transition-colors group"
              >
                <span>{group.label}</span>
                <ChevronRight
                  className={cn(
                    "h-3 w-3 transition-transform duration-300 opacity-50 group-hover:opacity-100",
                    isOpen && "rotate-90",
                  )}
                />
              </button>

              {isOpen && (
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = isActive(item.to);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        href={item.to}
                        onClick={onNavClick}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 group/item",
                          active
                            ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20"
                            : "text-muted-foreground hover:bg-muted/50 hover:text-foreground hover:shadow-sm",
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-center justify-center h-8 w-8 rounded-lg transition-colors",
                            active
                              ? "bg-primary/20"
                              : "bg-background/50 group-hover/item:bg-background",
                          )}
                        >
                          <Icon
                            className={cn("h-4 w-4", active && "text-primary")}
                          />
                        </div>
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge !== undefined && Number(item.badge) > 0 && (
                          <Badge
                            variant="destructive"
                            className="h-5 min-w-[20px] px-1.5 text-[10px] font-bold shadow-sm"
                          >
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

      {/* Footer */}
      <div className="mt-auto border-t border-border/50 p-3 space-y-3 bg-linear-to-t from-card/80 to-transparent backdrop-blur-sm">
        <Link href="/" onClick={onNavClick} className="block">
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "w-full justify-start gap-2 text-muted-foreground hover:text-foreground rounded-xl border-border/50 hover:bg-muted/50 hover:shadow-sm transition-all duration-300",
              collapsed && !isMobile && "justify-center px-2",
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
            "w-full justify-start gap-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted/50 hover:shadow-sm transition-all duration-300",
            collapsed && !isMobile && "justify-center px-2",
          )}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {(!collapsed || isMobile) && (
            <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
          )}
        </Button>

        {/* User Card */}
        <div
          className={cn(
            "p-3 rounded-2xl bg-muted/30 border border-border/50 shadow-sm",
            collapsed && !isMobile && "p-2 flex flex-col items-center gap-2",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-3",
              collapsed && !isMobile && "justify-center",
            )}
          >
            <Avatar className="h-10 w-10 border-2 border-background shadow-md shrink-0 ring-2 ring-primary/20">
              <AvatarFallback className="bg-linear-to-br from-primary/20 to-primary/5 text-primary font-bold text-sm">
                {getInitials(adminEmail)}
              </AvatarFallback>
            </Avatar>
            {(!collapsed || isMobile) && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-foreground">
                  Admin
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {adminEmail}
                </p>
              </div>
            )}
          </div>

          {(!collapsed || isMobile) && (
            <div className="mt-3 pt-3 border-t border-border/50 flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onNavClick?.();
                  navigate("/admin/account-settings");
                }}
                className="flex-1 justify-start gap-2 text-muted-foreground hover:text-foreground rounded-lg h-8 text-xs hover:bg-background"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Settings</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="flex-1 justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-lg h-8 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </Button>
            </div>
          )}

          {collapsed && !isMobile && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  onNavClick?.();
                  navigate("/admin/account-settings");
                }}
                className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg hover:bg-background"
              >
                <Settings className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-lg"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
});

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const navigate = useCallback((path: string) => router.push(path), [router]);
  const { settings } = useStoreSettings();
  const [collapsed, setCollapsed] = useState(false);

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
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved === "true") setCollapsed(true);
    setIsDark(!document.documentElement.classList.contains("light"));
  }, []);

  const queryClient = useQueryClient();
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
    staleTime: 15000,
  });

  useEffect(() => {
    const channel = supabase
      .channel("admin-active-orders-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: ["admin-active-orders-count"],
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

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

  useEffect(() => {
    if (mobileOpen) {
      setMobileOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const toggleGroup = useCallback((label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    const html = document.documentElement;
    if (html.classList.contains("light")) {
      html.classList.remove("light");
      window.localStorage.setItem("luxee-theme", "dark");
      setIsDark(true);
    } else {
      html.classList.add("light");
      window.localStorage.setItem("luxee-theme", "light");
      setIsDark(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      router.push("/admin/auth");
    } catch (error) {
      logger.error("Logout failed", error);
    }
  }, [router]);

  const isActive = useCallback(
    (path: string) => {
      if (path === "/admin") {
        return pathname === "/admin" || pathname === "/admin/dashboard";
      }
      return pathname.startsWith(path);
    },
    [pathname],
  );

  const getInitials = useCallback(
    (email: string) => email.slice(0, 2).toUpperCase(),
    [],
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
    storeName: settings.store_name,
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
          "fixed left-0 top-0 z-40 h-screen transition-[width] duration-300 ease-in-out hidden lg:block",
          "bg-linear-to-b from-background via-card to-muted/20 border-r border-border/50 shadow-xl shadow-black/5",
          collapsed ? "w-[76px]" : "w-72",
        )}
      >
        <SidebarBody {...sidebarProps} />

        <Button
          variant="outline"
          size="icon"
          aria-label="Toggle Sidebar"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 h-7 w-7 rounded-full border-border/50 bg-card shadow-md hover:bg-muted hover:scale-110 transition-all duration-300"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </Button>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-16 bg-card/80 backdrop-blur-lg border-b border-border/50 flex items-center justify-between px-4 shadow-sm">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open Mobile Menu"
              className="rounded-xl hover:bg-muted/50"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-80 p-0 bg-linear-to-b from-background via-card to-muted/10 border-r border-border/50"
          >
            <SidebarBody {...sidebarProps} isMobile />
          </SheetContent>
        </Sheet>

        <Link href="/admin" className="flex items-center gap-2 group">
          <div className="p-1.5 rounded-xl bg-linear-to-br from-primary to-primary/70 shadow-md shadow-primary/20 group-hover:scale-105 transition-transform">
            <Shield className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg bg-linear-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            {settings.store_name} Admin
          </span>
        </Link>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleDarkMode}
          aria-label="Toggle Dark Mode"
          className="rounded-xl hover:bg-muted/50"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          "transition-[padding] duration-300 ease-in-out",
          "lg:pl-72",
          collapsed && "lg:pl-[76px]",
          "pt-16 lg:pt-0",
        )}
      >
        <div className="min-h-screen">
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
