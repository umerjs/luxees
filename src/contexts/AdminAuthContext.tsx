import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
  useRef,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";
import { useAuth } from "@/contexts/AuthContext";

interface AdminAuthContextType {
  isAdmin: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  revalidate: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(
  undefined,
);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const {
    user,
    session,
    isLoading: authLoading,
    isAuthenticated: authAuthenticated,
  } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [adminChecked, setAdminChecked] = useState(false);
  const lastVerifiedUserId = useRef<string | null>(null);
  const verificationInProgress = useRef(false);
  const verificationRequestId = useRef(0);

  const verifyAdminStatus = useCallback(
    async (forceRefresh = false) => {
      if (verificationInProgress.current) return;

      if (!authAuthenticated || !user) {
        setIsAdmin(false);
        setAdminChecked(true);
        setIsLoading(false);
        lastVerifiedUserId.current = null;
        return;
      }

      if (!forceRefresh && lastVerifiedUserId.current === user.id) {
        setAdminChecked(true);
        setIsLoading(false);
        return;
      }

      verificationInProgress.current = true;
      const reqId = ++verificationRequestId.current;

      try {
        setIsLoading(true);
        setAdminChecked(false);

        const { data: userRoles, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (reqId !== verificationRequestId.current) return;

        if (roleError) {
          logger.error("Error checking admin role", roleError);
          setIsAdmin(false);
          setAdminChecked(true);
        } else {
          const adminStatus = !!userRoles;
          setIsAdmin(adminStatus);
          lastVerifiedUserId.current = user.id;
          setAdminChecked(true);
        }
      } catch (error) {
        if (reqId !== verificationRequestId.current) return;
        logger.error("Admin verification error", error);
        setIsAdmin(false);
        setAdminChecked(true);
      } finally {
        if (reqId === verificationRequestId.current) {
          setIsLoading(false);
          verificationInProgress.current = false;
        }
      }
    },
    [user, authAuthenticated],
  );

  useEffect(() => {
    if (authLoading) {
      setIsLoading(true);
      return;
    }

    if (!authAuthenticated || !user) {
      setIsAdmin(false);
      setAdminChecked(true);
      setIsLoading(false);
      lastVerifiedUserId.current = null;
      return;
    }

    verifyAdminStatus();
  }, [authLoading, authAuthenticated, user, verifyAdminStatus]);

  const contextValue: AdminAuthContextType = {
    isAdmin,
    isLoading: authLoading || (authAuthenticated && !adminChecked),
    isAuthenticated: authAuthenticated,
    userId: user?.id ?? null,
    revalidate: () => verifyAdminStatus(true),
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
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}
