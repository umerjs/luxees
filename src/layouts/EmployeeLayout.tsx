import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Loader2, LayoutDashboard, Truck, Package, MessageSquare, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const EmployeeLayout = () => {
    const { user, session, isLoading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [role, setRole] = useState<string | null>(null);
    const [checkingRole, setCheckingRole] = useState(true);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        const checkUserRole = async () => {
            if (!user) {
                if (!isLoading) {
                    navigate("/auth?redirect=/employee");
                }
                return;
            }

            try {
                const { data, error } = await supabase
                    .from("user_roles")
                    .select("role")
                    .eq("user_id", user.id)
                    .single();

                if (error) {
                    // If no role found or error, strictly deny access to employee area
                    // Unless they are super admin (handled separately usually, but for now strict)
                    console.error("Error checking role:", error);
                    toast.error("Unauthorized access");
                    navigate("/");
                    return;
                }

                const allowedRoles = ['admin', 'delivery', 'warehouse', 'support', 'product_manager', 'content_creator'];
                if (!data || !allowedRoles.includes(data.role)) {
                    toast.error("Access denied: Employee only area");
                    navigate("/");
                    return;
                }

                setRole(data.role);
            } catch (error) {
                console.error("Role check failed", error);
                navigate("/");
            } finally {
                setCheckingRole(false);
            }
        };

        if (!isLoading) {
            checkUserRole();
        }
    }, [user, isLoading, navigate]);

    const handleSignOut = async () => {
        try {
            await supabase.auth.signOut();
            navigate("/auth");
        } catch (error) {
            toast.error("Error signing out");
        }
    };

    if (isLoading || checkingRole) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    const navItems = [
        { label: "Overview", href: "/employee", icon: LayoutDashboard },
        { label: "Delivery", href: "/employee/delivery", icon: Truck, roles: ['admin', 'delivery'] },
        { label: "Warehouse", href: "/employee/warehouse", icon: Package, roles: ['admin', 'warehouse'] },
        { label: "Support", href: "/employee/support", icon: MessageSquare, roles: ['admin', 'support'] },
    ];

    const filteredNavItems = navItems.filter(item =>
        !item.roles || (role && item.roles.includes(role))
    );

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
            {/* Mobile Header */}
            <div className="md:hidden bg-white border-b p-4 flex items-center justify-between sticky top-0 z-50">
                <div className="flex items-center gap-2 font-bold text-lg text-primary">
                    <Package className="h-6 w-6" />
                    <span>Luxee Staff</span>
                </div>
                <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <Menu className="h-6 w-6" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-[80vw] sm:w-[350px] p-0">
                        <div className="flex flex-col h-full bg-white">
                            <div className="p-6 border-b">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-12 w-12 border-2 border-primary/10">
                                        <AvatarImage src={user?.user_metadata?.avatar_url} />
                                        <AvatarFallback className="bg-primary/5 text-primary">
                                            {user?.email?.substring(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-semibold truncate max-w-[180px]">{user?.email}</p>
                                        <p className="text-xs text-muted-foreground capitalize bg-primary/10 px-2 py-0.5 rounded-full inline-block mt-1">
                                            {role}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <nav className="flex-1 p-4 space-y-1">
                                {filteredNavItems.map((item) => (
                                    <Link
                                        key={item.href}
                                        to={item.href}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${location.pathname === item.href
                                                ? "bg-primary text-primary-foreground font-medium shadow-md"
                                                : "text-gray-600 hover:bg-gray-100"
                                            }`}
                                    >
                                        <item.icon className="h-5 w-5" />
                                        {item.label}
                                    </Link>
                                ))}
                            </nav>
                            <div className="p-4 border-t">
                                <Button
                                    variant="outline"
                                    className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100"
                                    onClick={handleSignOut}
                                >
                                    <LogOut className="h-4 w-4 mr-2" />
                                    Sign Out
                                </Button>
                            </div>
                        </div>
                    </SheetContent>
                </Sheet>
            </div>

            {/* Desktop Sidebar */}
            <div className="hidden md:flex flex-col w-64 bg-white border-r min-h-screen sticky top-0 h-screen">
                <div className="p-6 border-b">
                    <div className="flex items-center gap-2 font-bold text-xl text-primary">
                        <Package className="h-7 w-7" />
                        <span>Luxee Staff</span>
                    </div>
                </div>

                <div className="p-6 border-b bg-gray-50/50">
                    <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border border-gray-200">
                            <AvatarImage src={user?.user_metadata?.avatar_url} />
                            <AvatarFallback className="bg-white text-primary font-medium">
                                {user?.email?.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="overflow-hidden">
                            <p className="text-sm font-medium truncate" title={user?.email}>{user?.email}</p>
                            <p className="text-xs text-muted-foreground capitalize">{role}</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {filteredNavItems.map((item) => (
                        <Link
                            key={item.href}
                            to={item.href}
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${location.pathname === item.href
                                    ? "bg-primary/5 text-primary font-medium border-l-4 border-primary"
                                    : "text-gray-600 hover:bg-gray-100 border-l-4 border-transparent"
                                }`}
                        >
                            <item.icon className={`h-5 w-5 ${location.pathname === item.href ? "text-primary" : "text-gray-500"}`} />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="p-4 border-t">
                    <Button
                        variant="ghost"
                        className="w-full justify-start text-muted-foreground hover:text-foreground"
                        onClick={handleSignOut}
                    >
                        <LogOut className="h-4 w-4 mr-2" />
                        Sign Out
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <Outlet />
            </div>
        </div>
    );
};

export default EmployeeLayout;
