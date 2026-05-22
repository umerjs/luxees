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

const ADMIN_CACHE_KEY = "luxees:admin-verified";
const ADMIN_CACHE_TTL = 5 * 60 * 1000;

interface AdminCacheEntry {
  userId: string;
  isAdmin: boolean;
  expiresAt: number;
}

function readAdminCache(): AdminCacheEntry | null {
  try {
    const raw = sessionStorage.getItem(ADMIN_CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as AdminCacheEntry;
    if (Date.now() > entry.expiresAt) {
      sessionStorage.removeItem(ADMIN_CACHE_KEY);
      return null;
    }
    return entry;
  } catch {
    sessionStorage.removeItem(ADMIN_CACHE_KEY);
    return null;
  }
}

function writeAdminCache(userId: string, isAdmin: boolean): void {
  const entry: AdminCacheEntry = {
    userId,
    isAdmin,
    expiresAt: Date.now() + ADMIN_CACHE_TTL,
  };
  try {
    sessionStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // sessionStorage may be full or unavailable — cache is best-effort
  }
}

function clearAdminCache(): void {
  sessionStorage.removeItem(ADMIN_CACHE_KEY);
}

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
  const verificationInProgress = useRef(false);
  const verificationRequestId = useRef(0);

  const verifyAdminStatus = useCallback(
    async (forceRefresh = false) => {
      if (verificationInProgress.current) return;

      if (!authAuthenticated || !user) {
        setIsAdmin(false);
        setIsLoading(false);
        clearAdminCache();
        return;
      }

      if (!forceRefresh) {
        const cached = readAdminCache();
        if (cached && cached.userId === user.id) {
          setIsAdmin(cached.isAdmin);
          setIsLoading(false);
          return;
        }
      }

      verificationInProgress.current = true;
      const reqId = ++verificationRequestId.current;

      try {
        setIsLoading(true);

        const { data: userRoles, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (reqId !== verificationRequestId.current) return;

        const admin = !!userRoles && !roleError;
        setIsAdmin(admin);
        writeAdminCache(user.id, admin);
      } catch (error) {
        if (reqId !== verificationRequestId.current) return;
        logger.error("Admin verification error");
        setIsAdmin(false);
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
      setIsLoading(false);
      clearAdminCache();
      return;
    }

    verifyAdminStatus();
  }, [authLoading, authAuthenticated, user, verifyAdminStatus]);

  const contextValue: AdminAuthContextType = {
    isAdmin,
    isLoading: authLoading || (authAuthenticated && isLoading),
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
