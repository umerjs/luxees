import {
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

// Security: Reduced cache duration to minimize window for privilege escalation
// Admin status should be verified frequently for security-sensitive operations
const ADMIN_CACHE_KEY = "admin_status_cache_v2"; // Versioned key for cache invalidation
const ADMIN_CACHE_DURATION = 60 * 1000; // 1 minute (reduced from 5 minutes for security)

interface AdminCache {
  isAdmin: boolean;
  userId: string;
  timestamp: number;
  // Security: Add signature to detect tampering
  signature: string;
}

// Security: Generate a simple signature to detect cache tampering
// This is not cryptographically secure but adds a layer of protection
const generateCacheSignature = (
  userId: string,
  isAdmin: boolean,
  timestamp: number,
): string => {
  const data = `${userId}:${isAdmin}:${timestamp}:${userId.length}`;
  // Simple hash function for basic tampering detection
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(16);
};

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

  // Get cached admin status with signature verification
  const getCachedAdminStatus = useCallback((userId: string): boolean | null => {
    try {
      const cached = sessionStorage.getItem(ADMIN_CACHE_KEY);
      if (cached) {
        const data: AdminCache = JSON.parse(cached);

        // Security: Verify signature to detect tampering
        const expectedSignature = generateCacheSignature(
          data.userId,
          data.isAdmin,
          data.timestamp,
        );
        if (data.signature !== expectedSignature) {
          // Cache has been tampered with - clear it
          sessionStorage.removeItem(ADMIN_CACHE_KEY);
          return null;
        }

        // Security: Verify the cached user ID matches
        if (data.userId !== userId) {
          return null;
        }

        // Check if cache is still valid
        if (Date.now() - data.timestamp < ADMIN_CACHE_DURATION) {
          return data.isAdmin;
        }
      }
    } catch (e) {
      // Invalid cache format - clear it
      sessionStorage.removeItem(ADMIN_CACHE_KEY);
    }
    return null;
  }, []);

  // Set cached admin status with signature
  const setCachedAdminStatus = useCallback(
    (userId: string, adminStatus: boolean) => {
      try {
        const timestamp = Date.now();
        const signature = generateCacheSignature(
          userId,
          adminStatus,
          timestamp,
        );
        const data: AdminCache = {
          isAdmin: adminStatus,
          userId,
          timestamp,
          signature,
        };
        sessionStorage.setItem(ADMIN_CACHE_KEY, JSON.stringify(data));
      } catch (e) {
        // Ignore cache errors
      }
    },
    [],
  );

  // Clear admin cache
  const clearAdminCache = useCallback(() => {
    try {
      sessionStorage.removeItem(ADMIN_CACHE_KEY);
    } catch (e) {
      // Ignore cache errors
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
        clearAdminCache();
        return;
      }

      // Skip if already verified for this user (unless forced)
      if (!forceRefresh && lastVerifiedUserId.current === user.id) {
        return;
      }

      // Check cache first (unless forced)
      // Security: Cache is short-lived and signed to prevent tampering
      if (!forceRefresh) {
        const cachedStatus = getCachedAdminStatus(user.id);
        if (cachedStatus !== null) {
          setIsAdmin(cachedStatus);
          setIsLoading(false);
          lastVerifiedUserId.current = user.id;
          return;
        }
      }

      verificationInProgress.current = true;

      try {
        setIsLoading(true);

        // Security: Always verify admin role from database for sensitive operations
        // The cache is only used for UI optimization, not for actual authorization
        const { data: userRoles, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (roleError) {
          logger.error("Error checking admin role", roleError);
          setIsAdmin(false);
          clearAdminCache();
        } else {
          const adminStatus = !!userRoles;
          setIsAdmin(adminStatus);
          setCachedAdminStatus(user.id, adminStatus);
          lastVerifiedUserId.current = user.id;
          logger.info("Admin status verified", {
            userId: user.id,
            isAdmin: adminStatus,
          });
        }
      } catch (error) {
        logger.error("Admin verification error", error);
        setIsAdmin(false);
        clearAdminCache();
      } finally {
        setIsLoading(false);
        verificationInProgress.current = false;
      }
    },
    [
      user,
      authAuthenticated,
      getCachedAdminStatus,
      setCachedAdminStatus,
      clearAdminCache,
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
      clearAdminCache();
      return;
    }

    // User is authenticated, verify admin status
    verifyAdminStatus();
  }, [
    authLoading,
    authAuthenticated,
    user,
    verifyAdminStatus,
    clearAdminCache,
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
        clearAdminCache();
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
  }, [user, verifyAdminStatus, clearAdminCache]);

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
