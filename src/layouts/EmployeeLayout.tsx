import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Loader2, Menu, Package } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { EmployeeNavigation } from "@/components/employee/EmployeeNavigation";

const ALLOWED_ROLES = [
  "admin",
  "employee",
  "delivery",
  "warehouse",
  "support",
  "product_manager",
  "content_creator",
];

const EmployeeLayout = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<string | null>(null);
  const [checkingRole, setCheckingRole] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const checkUserRole = async () => {
      if (!user) {
        if (!isLoading) navigate("/auth?redirect=/employee");
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .single();

        if (error || !data || !ALLOWED_ROLES.includes(data.role)) {
          toast.error("Access denied: Employee only area");
          navigate("/");
          return;
        }

        setRole(data.role);
      } catch {
        navigate("/");
      } finally {
        setCheckingRole(false);
      }
    };

    if (!isLoading) checkUserRole();
  }, [user, isLoading, navigate]);

  if (isLoading || checkingRole) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-gradient-to-br from-indigo-600 to-slate-800 rounded-lg">
            <Package className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg text-slate-800 dark:text-slate-100">LUXE Staff</span>
        </div>
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <Menu className="h-6 w-6 text-slate-600 dark:text-slate-400" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] p-0 border-r-indigo-500/10">
            <EmployeeNavigation role={role} onNavigate={() => setIsMobileMenuOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 min-h-screen sticky top-0 h-screen shadow-xl shadow-slate-200/50 dark:shadow-none">
        <EmployeeNavigation role={role} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto custom-scrollbar">
        <div className="min-h-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default EmployeeLayout;
