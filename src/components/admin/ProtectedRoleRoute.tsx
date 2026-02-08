import { useEffect, useState, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type ProtectedRoleRouteProps = {
    children: ReactNode;
    allowedRoles: string[];
};

export function ProtectedRoleRoute({ children, allowedRoles }: ProtectedRoleRouteProps) {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user, isLoading: authLoading, isAuthenticated } = useAuth();
    const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
    const [checkingRole, setCheckingRole] = useState(true);

    useEffect(() => {
        const checkRole = async () => {
            // Wait for auth to initialize
            if (authLoading) return;

            if (!isAuthenticated || !user) {
                setIsAuthorized(false);
                setCheckingRole(false);
                return;
            }

            try {
                const { data: userRoles, error } = await supabase
                    .from('user_roles')
                    .select('role')
                    .eq('user_id', user.id)
                    .maybeSingle();

                if (error) {
                    console.error("Error checking role:", error);
                    setIsAuthorized(false);
                } else if (userRoles && allowedRoles.includes(userRoles.role)) {
                    setIsAuthorized(true);
                } else {
                    setIsAuthorized(false);
                }
            } catch (error) {
                console.error("Role verification failed:", error);
                setIsAuthorized(false);
            } finally {
                setCheckingRole(false);
            }
        };

        checkRole();
    }, [user, authLoading, isAuthenticated, allowedRoles]);

    useEffect(() => {
        if (!checkingRole && !authLoading) {
            if (isAuthorized === false) {
                toast({
                    title: "Access Denied",
                    description: "You do not have permission to view this page",
                    variant: "destructive",
                });
                // Redirect to home or admin auth depending on context, using home for safety
                navigate('/');
            }
        }
    }, [isAuthorized, checkingRole, authLoading, navigate, toast]);

    if (authLoading || checkingRole) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">Verifying access...</p>
                </div>
            </div>
        );
    }

    if (!isAuthorized) {
        return null;
    }

    return <>{children}</>;
}
