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
  const tokenRefreshAttempted = useRef(false);

  const refreshSession = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        logger.warn("Session refresh failed", error);
        return;
      }
      if (data.session) {
        setSession(data.session);
        setUser(data.session.user);
      }
    } catch (err) {
      logger.warn("Session refresh exception", err);
    }
  }, []);

  const signOut = useCallback(async () => {
    clearQueryCache();
    try {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
    } catch (err) {
      logger.error("Error signing out", err);
      setSession(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    // Immediately get the initial session to hydrate reliably without a 3-second delay
    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession }, error }) => {
        if (!isMounted) return;
        if (error) {
          logger.error("Error getting session", error);
        }
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setIsLoading(false);
        initialHydrationDone.current = true;
        if (currentSession?.user) {
          tokenRefreshAttempted.current = false;
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (!isMounted) return;

      logger.info("Auth state change", {
        event,
        userId: currentSession?.user?.id,
      });

      switch (event) {
        case "INITIAL_SESSION": {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);

          if (!currentSession?.user) {
            setIsLoading(false);
            initialHydrationDone.current = true;
          } else {
            initialHydrationDone.current = true;
            tokenRefreshAttempted.current = false;
          }
          break;
        }

        case "TOKEN_REFRESHED": {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          tokenRefreshAttempted.current = true;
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
          if (!initialHydrationDone.current || !tokenRefreshAttempted.current) {
            tokenRefreshAttempted.current = true;
          }
          setSession(null);
          setUser(null);
          setIsLoading(false);
          clearQueryCache();
          break;
        }

        default:
          if (currentSession) {
            setSession(currentSession);
            setUser(currentSession.user);
          }
          break;
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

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
