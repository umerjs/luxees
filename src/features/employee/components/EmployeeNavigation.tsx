"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/app/providers/AuthContext";
import { supabase } from "@/shared/lib/supabase/client";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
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
  Warehouse,
  PenSquare,
} from "lucide-react";
import { toast } from "sonner";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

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
  {
    label: "Deliveries",
    href: "/employee/delivery",
    icon: Truck,
    roles: ["admin", "delivery"],
  },
  {
    label: "Support",
    href: "/employee/support",
    icon: MessageSquare,
    roles: ["admin", "support"],
  },
  {
    label: "Warehouse Ops",
    href: "/employee/warehouse",
    icon: Warehouse,
    roles: ["admin", "warehouse"],
  },
  {
    label: "Product Manager",
    href: "/employee/product-manager",
    icon: Package,
    roles: ["admin", "product_manager"],
  },
  {
    label: "Content Creator",
    href: "/employee/content-creator",
    icon: PenSquare,
    roles: ["admin", "content_creator"],
  },
  {
    label: "Job Applications",
    href: "/admin/job-applications",
    icon: FileText,
    roles: ["admin", "support", "content_creator"],
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
    roles: ["admin"],
  },
];

export const EmployeeNavigation = ({
  role,
  onNavigate,
}: EmployeeNavigationProps) => {
  const { settings } = useStoreSettings();
  const { user } = useAuth();
  const pathname = usePathname() || "/employee";
  const router = useRouter();

  const isActive = (href: string) => {
    if (href === "/employee") return pathname === "/employee";
    return pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      router.push("/auth");
    } catch {
      toast.error("Error signing out");
    }
  };

  const filteredRoleItems = roleSpecificItems.filter(
    (item) => role && item.roles.includes(role),
  );

  const allNavItems = [...baseNavItems, ...filteredRoleItems];

  return (
    <div className="flex flex-col h-full bg-muted/50 dark:bg-background/50">
      {/* Brand */}
      <div className="p-6 border-b border-border bg-background/50 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-linear-to-br from-amber-600 to-slate-800 rounded-xl shadow-lg shadow-amber-500/20">
            <Package className="h-6 w-6 text-white" />
          </div>
          <span className="font-display font-bold text-xl bg-linear-to-r from-amber-600 to-slate-900 dark:to-slate-100 bg-clip-text text-transparent">
            {settings.store_name} Staff
          </span>
        </div>
      </div>

      {/* User info */}
      <div className="mx-4 my-6 p-4 rounded-2xl bg-card/40 border border-border shadow-sm shadow-sm dark:shadow-none">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border border-border dark:border-border shadow-inner">
            <AvatarImage src={user?.user_metadata?.avatar_url} />
            <AvatarFallback className="bg-linear-to-br from-amber-500/10 to-slate-500/10 text-amber-600 dark:text-amber-400 font-bold">
              {user?.email?.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="overflow-hidden">
            <p
              className="text-sm font-bold text-foreground dark:text-muted-foreground truncate"
              title={user?.email}
            >
              {user?.user_metadata?.full_name || user?.email?.split("@")[0]}
            </p>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">
                {role || "Staff"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto custom-scrollbar">
        {allNavItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
                active
                  ? "bg-amber-600 text-white shadow-lg shadow-amber-500/30 font-semibold"
                  : "text-muted-foreground hover:bg-secondary/50 dark:hover:bg-card/50 hover:text-amber-600 dark:hover:text-amber-400"
              }`}
            >
              <item.icon
                className={`h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${active ? "text-white" : "text-muted-foreground group-hover:text-amber-500"}`}
              />
              <span className="text-sm tracking-wide">{item.label}</span>
              {active && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="p-4 border-t border-border bg-white/30 dark:bg-background/30">
        <Button
          variant="ghost"
          className="w-full justify-start rounded-xl text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 transition-all duration-300 group"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-3 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-medium">Sign Out</span>
        </Button>
      </div>
    </div>
  );
};
