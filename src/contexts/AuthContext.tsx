import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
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

    // Single authoritative auth listener — all other contexts derive from this.
    // Supabase v2 fires INITIAL_SESSION synchronously upon subscription,
    // so we no longer need a separate getSession() call.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (!isMounted) return;

      logger.info("Auth state change", { event, userId: currentSession?.user?.id });

      switch (event) {
        case "INITIAL_SESSION":
          // Hydrate from stored session — this fires synchronously on mount.
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setIsLoading(false);
          break;

        case "SIGNED_IN":
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setIsLoading(false);
          // Invalidate all cached queries so they refetch with the new auth token
          invalidateAllQueries();
          break;

        case "TOKEN_REFRESHED":
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          break;

        case "SIGNED_OUT":
          setSession(null);
          setUser(null);
          // Clear the entire query cache — no stale authenticated data should remain
          clearQueryCache();
          break;

        default:
          // USER_UPDATED, MFA_CHALLENGE_VERIFIED, etc.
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
