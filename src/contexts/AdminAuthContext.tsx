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
  const lastVerifiedUserId = useRef<string | null>(null);
  const verificationInProgress = useRef(false);

  // Security: MED-002 fix — Removed insecure browser caching of admin privileges.
  // Cache tampering is now impossible because every navigation correctly checks the database.
  // We'll clean up any left-over legacy caches if we hit a non-admin path.
  const cleanUpLegacyCache = useCallback(() => {
    try {
      sessionStorage.removeItem("admin_status_cache_v2");
    } catch (e) {
      // Ignored
    }
  }, []);

  const verifyAdminStatus = useCallback(
    async (forceRefresh = false) => {
      // Prevent concurrent verification
      if (verificationInProgress.current) return;

      // If not authenticated via main auth, clear admin state
      if (!authAuthenticated || !user) {
        setIsAdmin(false);
        setIsLoading(false);
        lastVerifiedUserId.current = null;
        cleanUpLegacyCache();
        return;
      }

      // Skip if already verified for this user (unless forced)
      if (!forceRefresh && lastVerifiedUserId.current === user.id) {
        return;
      }

      verificationInProgress.current = true;

      try {
        setIsLoading(true);

        const { data: userRoles, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (roleError) {
          logger.error("Error checking admin role", roleError);
          setIsAdmin(false);
          cleanUpLegacyCache();
        } else {
          const adminStatus = !!userRoles;
          setIsAdmin(adminStatus);
          lastVerifiedUserId.current = user.id;

          if (!adminStatus) {
            cleanUpLegacyCache();
          }

          logger.info("Admin status verified", {
            userId: user.id,
            isAdmin: adminStatus,
          });
        }
      } catch (error) {
        logger.error("Admin verification error", error);
        setIsAdmin(false);
        cleanUpLegacyCache();
      } finally {
        setIsLoading(false);
        verificationInProgress.current = false;
      }
    },
    [
      user,
      authAuthenticated,
      cleanUpLegacyCache,
    ],
  );

  // React to auth state changes from parent AuthContext
  useEffect(() => {
    if (authLoading) {
      // Still loading auth, keep admin loading too
      setIsLoading(true);
      return;
    }

    if (!authAuthenticated || !user) {
      // Not authenticated, clear admin state
      setIsAdmin(false);
      setIsLoading(false);
      lastVerifiedUserId.current = null;
      cleanUpLegacyCache();
      return;
    }

    // User is authenticated, verify admin status
    verifyAdminStatus();
  }, [
    authLoading,
    authAuthenticated,
    user,
    verifyAdminStatus,
    cleanUpLegacyCache,
  ]);

  // Listen for auth state changes specifically for token refresh and sign out
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setIsAdmin(false);
        setIsLoading(false);
        lastVerifiedUserId.current = null;
        cleanUpLegacyCache();
      } else if (event === "TOKEN_REFRESHED") {
        // Re-verify admin status with fresh token
        if (user) {
          // Use setTimeout to avoid potential deadlock
          setTimeout(() => {
            verifyAdminStatus(true);
          }, 0);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [user, verifyAdminStatus, cleanUpLegacyCache]);

  const contextValue: AdminAuthContextType = {
    isAdmin,
    isLoading: isLoading || authLoading,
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
