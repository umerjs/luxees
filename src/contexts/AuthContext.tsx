import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  ReactNode,
} from "react";
import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";
import { invalidateAllQueries, clearQueryCache } from "@/lib/queryClient";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const initialHydrationDone = useRef(false);
  const hasInitialized = useRef(false);
  const authListenerRef = useRef<{ unsubscribe: () => void } | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        logger.warn("Session refresh failed", error.message);
        return;
      }
      if (data.session) {
        setSession(data.session);
        setUser(data.session.user);
      }
    } catch (err) {
      logger.warn("Session refresh exception");
    }
  }, []);

  const signOut = useCallback(async () => {
    clearQueryCache();
    try {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
    } catch (err) {
      logger.error("Error signing out");
      setSession(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    // Single source of truth: use onAuthStateChange which fires INITIAL_SESSION
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      logger.info(`Auth state change: ${event}`);

      switch (event) {
        case "INITIAL_SESSION": {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setIsLoading(false);
          initialHydrationDone.current = true;
          break;
        }

        case "TOKEN_REFRESHED": {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setIsLoading(false);
          break;
        }

        case "SIGNED_IN": {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setIsLoading(false);
          invalidateAllQueries();
          break;
        }

        case "SIGNED_OUT": {
          setSession(null);
          setUser(null);
          setIsLoading(false);
          clearQueryCache();
          break;
        }

        case "USER_UPDATED": {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          break;
        }
      }
    });

    authListenerRef.current = subscription;

    return () => {
      subscription.unsubscribe();
      authListenerRef.current = null;
    };
  }, []);

  // Refresh session when app regains focus, preventing stale sessions silently failing
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshSession();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshSession]);

  const value: AuthContextType = {
    user,
    session,
    isLoading,
    isAuthenticated: !!session,
    signOut,
    refreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
