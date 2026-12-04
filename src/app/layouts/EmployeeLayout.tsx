"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import { Button } from "@/shared/ui/button";
import { Loader2, Menu, Package } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetTrigger } from "@/shared/ui/sheet";
import { EmployeeNavigation } from "@/features/employee/components/EmployeeNavigation";
import ErrorBoundary from "@/app/providers/ErrorBoundary";

const ALLOWED_ROLES = [
  "admin",
  "employee",
  "delivery",
  "warehouse",
  "support",
  "product_manager",
  "content_creator",
];

const EmployeeLayout = ({ children }: { children?: ReactNode }) => {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [checkingRole, setCheckingRole] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const checkUserRole = async () => {
      if (!user) {
        if (!isLoading) router.push("/auth?redirect=/employee");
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
          router.push("/");
          return;
        }

        setRole(data.role);
      } catch {
        router.push("/");
      } finally {
        setCheckingRole(false);
      }
    };

    if (!isLoading) checkUserRole();
  }, [user, isLoading, router]);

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
      <header className="md:hidden bg-card/80 backdrop-blur-xl border-b border-border p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary rounded-lg">
            <Package className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg text-foreground">Luxee Staff</span>
        </div>
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl"
              aria-label="Open Mobile Menu"
            >
              <Menu className="h-6 w-6 text-muted-foreground" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[280px] p-0 border-r-primary/10"
          >
            <EmployeeNavigation
              role={role}
              onNavigate={() => setIsMobileMenuOpen(false)}
            />
          </SheetContent>
        </Sheet>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 bg-card border-r border-border min-h-screen sticky top-0 h-screen shadow-xl shadow-background/50 dark:shadow-none">
        <EmployeeNavigation role={role} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto custom-scrollbar">
        <div className="min-h-full">
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </main>
    </div>
  );
};

export default EmployeeLayout;
