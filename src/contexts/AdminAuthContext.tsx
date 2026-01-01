import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";

interface AdminAuthContextType {
  isAdmin: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  revalidate: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const verifyAdminStatus = useCallback(async () => {
    try {
      setIsLoading(true);
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        logger.error('Error getting session', sessionError);
        setIsAuthenticated(false);
        setIsAdmin(false);
        setUserId(null);
        return;
      }

      if (!session) {
        setIsAuthenticated(false);
        setIsAdmin(false);
        setUserId(null);
        return;
      }

      setIsAuthenticated(true);
      setUserId(session.user.id);

      // Check admin role from database - NEVER trust client-side data
      const { data: userRoles, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .eq('role', 'admin')
        .maybeSingle();

      if (roleError) {
        logger.error('Error checking admin role', roleError);
        setIsAdmin(false);
        return;
      }
      
      setIsAdmin(!!userRoles);
    } catch (error) {
      logger.error('Admin verification error', error);
      setIsAdmin(false);
      setIsAuthenticated(false);
      setUserId(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial verification
    verifyAdminStatus();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        verifyAdminStatus();
      }
    });

    return () => subscription.unsubscribe();
  }, [verifyAdminStatus]);

  const contextValue: AdminAuthContextType = {
    isAdmin,
    isLoading,
    isAuthenticated,
    userId,
    revalidate: verifyAdminStatus,
  };

  return (
    <AdminAuthContext.Provider value={contextValue}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextType {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
