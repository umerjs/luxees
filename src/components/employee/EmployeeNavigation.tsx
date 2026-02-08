import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  Users,
  LogOut,
  Truck,
  MessageSquare,
  FileText,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface EmployeeNavigationProps {
  role: string | null;
  onNavigate?: () => void;
}

const baseNavItems = [
  { label: "Dashboard", href: "/employee", icon: LayoutDashboard },
  { label: "Orders", href: "/employee/orders", icon: ClipboardList },
  { label: "Inventory", href: "/employee/inventory", icon: Package },
  { label: "Customers", href: "/employee/customers", icon: Users },
];

const roleSpecificItems = [
  { label: "Deliveries", href: "/employee/delivery", icon: Truck, roles: ["admin", "delivery"] },
  { label: "Job Applications", href: "/admin/job-applications", icon: FileText, roles: ["admin", "support"] },
  { label: "Settings", href: "/admin/settings", icon: Settings, roles: ["admin"] },
  { label: "Support", href: "/employee/support", icon: MessageSquare, roles: ["admin", "support"] },
];

export const EmployeeNavigation = ({ role, onNavigate }: EmployeeNavigationProps) => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (href: string) => {
    if (href === "/employee") return location.pathname === "/employee";
    return location.pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/auth");
    } catch {
      toast.error("Error signing out");
    }
  };

  const filteredRoleItems = roleSpecificItems.filter(
    (item) => role && item.roles.includes(role)
  );

  const allNavItems = [...baseNavItems, ...filteredRoleItems];

  return (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="p-6 border-b">
        <div className="flex items-center gap-2 font-bold text-xl text-primary">
          <Package className="h-7 w-7" />
          <span>LUXE Staff</span>
        </div>
      </div>

      {/* User info */}
      <div className="p-4 border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border border-border">
            <AvatarImage src={user?.user_metadata?.avatar_url} />
            <AvatarFallback className="bg-primary/5 text-primary font-medium">
              {user?.email?.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate" title={user?.email}>
              {user?.user_metadata?.full_name || user?.email?.split("@")[0]}
            </p>
            <p className="text-xs text-muted-foreground capitalize">{role}</p>
          </div>
        </div>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {allNavItems.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-sm font-medium ${isActive(item.href)
              ? "bg-primary text-primary-foreground shadow-md"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Sign out */}
      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-destructive"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
};
