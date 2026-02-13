import { useState, useEffect, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
    UserPlus,
    Mail,
    FileText,
    MessageSquare,
    Star,
    HelpCircle,
    PenTool,
    Percent,
    Ticket as TicketStart,
    Megaphone,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { logger } from "@/lib/logger";
import { AdminCommandPalette } from "@/components/admin/AdminCommandPalette";

interface AdminLayoutProps {
    children: ReactNode;
}

interface NavItem {
    to: string;
    label: string;
    icon: React.ElementType;
    badge?: number | string; // Updated to allow string for "New" etc
}

interface NavGroup {
    label: string;
    items: NavItem[];
}

const SIDEBAR_COLLAPSED_KEY = "admin_sidebar_collapsed";

export default function AdminLayout({ children }: AdminLayoutProps) {
    const location = useLocation();
    const navigate = useNavigate();
    const [collapsed, setCollapsed] = useState(() => {
        const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
        return saved === "true";
    });
    // Track open groups (by label)
    const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
        "Store Management": true,
        "Operations": true,
        "Human Resources": false,
        "Content": false,
        "Communications": false,
        "Customer Support": false,
    });

    const [mobileOpen, setMobileOpen] = useState(false);
    const [adminEmail, setAdminEmail] = useState("");
    const [isDark, setIsDark] = useState(() =>
        document.documentElement.classList.contains("dark")
    );

    // Fetch active orders count for badge (including pending, processing, and shipped)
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
    });

    useEffect(() => {
        const getAdminEmail = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) setAdminEmail(user.email || "");
        };
        getAdminEmail();
    }, []);

    useEffect(() => {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed.toString());
    }, [collapsed]);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    const toggleGroup = (label: string) => {
        setOpenGroups(prev => ({ ...prev, [label]: !prev[label] }));
    };

    const toggleDarkMode = () => {
        const html = document.documentElement;
        if (html.classList.contains("dark")) {
            html.classList.remove("dark");
            setIsDark(false);
        } else {
            html.classList.add("dark");
            setIsDark(true);
        }
    };

    const handleLogout = async () => {
        try {
            await supabase.auth.signOut();
            navigate("/admin/auth");
        } catch (error) {
            logger.error("Logout failed", error);
        }
    };

    const navGroups: NavGroup[] = [
        {
            label: "Store Management",
            items: [
                { to: "/admin", label: "Overview", icon: LayoutDashboard },
                { to: "/admin/products", label: "Products", icon: Package },
                { to: "/admin/categories", label: "Categories", icon: Tag },
                { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
            ]
        },
        {
            label: "Operations",
            items: [
                { to: "/admin/orders", label: "Orders", icon: ShoppingCart, badge: activeOrdersCount },
                { to: "/admin/returns", label: "Returns", icon: LogOut },
                { to: "/admin/abandoned-carts", label: "Abandoned Carts", icon: ShoppingCart },
                { to: "/admin/sale", label: "Sales & Promos", icon: Percent },
                { to: "/admin/discount-codes", label: "Discount Codes", icon: TicketStart },
                { to: "/admin/advertisements", label: "Ads", icon: Megaphone },
            ]
        },
        {
            label: "Human Resources",
            items: [
                { to: "/admin/employees", label: "Employees", icon: Shield },
                { to: "/admin/job-postings", label: "Job Postings", icon: Briefcase },
                { to: "/admin/job-applications", label: "Applications", icon: UserPlus },
            ]
        },
        {
            label: "Communications",
            items: [
                { to: "/admin/emails", label: "Email Marketing", icon: Mail },
                { to: "/admin/email-templates", label: "Templates", icon: FileText },
                { to: "/admin/messages", label: "Messages", icon: MessageSquare },
                { to: "/admin/reviews", label: "Reviews", icon: Star },
                { to: "/admin/faq", label: "FAQ", icon: HelpCircle },
            ]
        },
        {
            label: "Customer Support",
            items: [
                { to: "/admin/customers", label: "Customers", icon: Users },
            ]
        },
        {
            label: "Content",
            items: [
                { to: "/admin/blog", label: "Blog", icon: PenTool },
            ]
        },
        {
            label: "System",
            items: [
                { to: "/admin/settings", label: "Settings", icon: Settings },
            ]
        }
    ];

    const isActive = (path: string) => {
        if (path === "/admin") {
            return location.pathname === "/admin" || location.pathname === "/admin/dashboard";
        }
        return location.pathname.startsWith(path);
    };

    const getInitials = (email: string) => email.slice(0, 2).toUpperCase();

    const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
        <div className="flex flex-col h-full bg-card">
            {/* Header */}
            <div className={cn(
                "flex items-center gap-3 px-4 py-5 border-b border-border/50 bg-card z-20 sticky top-0",
                collapsed && !isMobile && "justify-center px-2"
            )}>
                <Link to="/admin" className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20">
                        <Shield className="h-5 w-5 text-white" />
                    </div>
                    {(!collapsed || isMobile) && (
                        <div>
                            <div className="font-bold text-lg bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                Luxee Admin
                            </div>
                            <div className="text-[10px] text-muted-foreground -mt-0.5">Control Panel</div>
                        </div>
                    )}
                </Link>
            </div>

            {/* Command Palette - only when expanded */}
            {(!collapsed || isMobile) && (
                <div className="px-3 py-3 border-b border-border/50 bg-card z-10 sticky top-[73px]">
                    <AdminCommandPalette />
                </div>
            )}

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-4 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                {navGroups.map((group) => {
                    const hasActiveChild = group.items.some(item => isActive(item.to));
                    const isOpen = openGroups[group.label] || hasActiveChild;

                    if (collapsed && !isMobile) {
                        return (
                            <div key={group.label} className="space-y-1 pt-2 border-t border-border/30 first:border-0 first:pt-0">
                                {group.items.map(item => (
                                    <Tooltip key={item.to} delayDuration={0}>
                                        <TooltipTrigger asChild>
                                            <Link
                                                to={item.to}
                                                className={cn(
                                                    "flex items-center justify-center p-2 rounded-xl transition-all",
                                                    isActive(item.to)
                                                        ? "bg-indigo-500/10 text-indigo-600"
                                                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                                )}
                                            >
                                                <item.icon className="h-5 w-5" />
                                            </Link>
                                        </TooltipTrigger>
                                        <TooltipContent side="right" className="flex items-center gap-2">
                                            {item.label}
                                            {item.badge && (
                                                <Badge className="h-4 px-1 bg-rose-500 text-white border-0 text-[9px]">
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
                                className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors group"
                            >
                                <span>{group.label}</span>
                                <ChevronRight
                                    className={cn(
                                        "h-3 w-3 transition-transform duration-200 opacity-50 group-hover:opacity-100",
                                        isOpen && "transform rotate-90"
                                    )}
                                />
                            </button>

                            {isOpen && (
                                <div className="space-y-1 animate-in slide-in-from-top-2 fade-in duration-200">
                                    {group.items.map((item) => {
                                        const active = isActive(item.to);
                                        const Icon = item.icon;
                                        return (
                                            <Link
                                                key={item.to}
                                                to={item.to}
                                                className={cn(
                                                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ml-1",
                                                    active
                                                        ? "bg-gradient-to-r from-indigo-500/10 to-purple-500/10 text-indigo-700 dark:text-indigo-300 shadow-sm border border-indigo-500/10"
                                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
                                                )}
                                            >
                                                <Icon className={cn("h-4 w-4 flex-shrink-0", active && "text-indigo-600 dark:text-indigo-400")} />
                                                <span className="flex-1 truncate">{item.label}</span>
                                                {item.badge && (
                                                    <Badge className="h-5 min-w-[20px] px-1.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white border-0 text-[10px] font-bold shadow-sm">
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
            <div className="mt-auto border-t border-border/50 p-3 space-y-2">
                {/* View Store Button */}
                <Link to="/" className="block">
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

                {/* Dark Mode Toggle */}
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
                    {(!collapsed || isMobile) && <span>{isDark ? "Light Mode" : "Dark Mode"}</span>}
                </Button>

                <Separator className="my-2" />

                {/* User Menu */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start gap-3 px-2 py-5 h-auto",
                                collapsed && !isMobile && "justify-center"
                            )}
                        >
                            <Avatar className="h-9 w-9 border-2 border-indigo-500/30">
                                <AvatarFallback className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
                                    {getInitials(adminEmail)}
                                </AvatarFallback>
                            </Avatar>
                            {(!collapsed || isMobile) && (
                                <div className="flex-1 text-left overflow-hidden">
                                    <p className="text-sm font-medium truncate">Admin</p>
                                    <p className="text-xs text-muted-foreground truncate">{adminEmail}</p>
                                </div>
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>
                            <div className="flex items-center gap-2">
                                <Badge className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-0 text-xs">
                                    Admin
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 truncate">{adminEmail}</p>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate("/admin/settings")}>
                            <Settings className="mr-2 h-4 w-4" />
                            Settings
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                            <LogOut className="mr-2 h-4 w-4" />
                            Logout
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
            {/* Desktop Sidebar */}
            <aside
                className={cn(
                    "fixed left-0 top-0 z-40 h-screen bg-card/95 backdrop-blur-xl border-r border-border/50 transition-all duration-300 hidden lg:block",
                    collapsed ? "w-[72px]" : "w-64"
                )}
            >
                <SidebarContent />

                {/* Collapse Toggle */}
                <Button
                    variant="ghost"
                    size="icon"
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
            <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-card/95 backdrop-blur-xl border-b border-border/50 flex items-center justify-between px-4">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <Menu className="h-5 w-5" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-72 p-0">
                        <SidebarContent isMobile />
                    </SheetContent>
                </Sheet>

                <Link to="/admin" className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
                        <Shield className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-bold text-lg bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        Luxee Admin
                    </span>
                </Link>

                <Button variant="ghost" size="icon" onClick={toggleDarkMode}>
                    {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
            </header>

            {/* Main Content */}
            <main
                className={cn(
                    "transition-all duration-300",
                    "lg:pl-64",
                    collapsed && "lg:pl-[72px]",
                    "pt-14 lg:pt-0"
                )}
            >
                <div className="min-h-screen">
                    {children}
                </div>
            </main>
        </div>
    );
}
