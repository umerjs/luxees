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
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden bg-card border-b p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2 font-bold text-lg text-primary">
          <Package className="h-6 w-6" />
          <span>LUXE Staff</span>
        </div>
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] p-0">
            <EmployeeNavigation role={role} onNavigate={() => setIsMobileMenuOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-card border-r min-h-screen sticky top-0 h-screen">
        <EmployeeNavigation role={role} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default EmployeeLayout;
