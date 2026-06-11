import { useCallback, useEffect, useRef, useState } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { invalidateAllQueries, clearQueryCache } from "@/shared/lib/queryClient";

interface UseAuthReturn {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const listenerRef = useRef<{ unsubscribe: () => void } | null>(null);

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
    } catch {
      logger.warn("Session refresh exception");
    }
  }, []);

  const signOut = useCallback(async () => {
    clearQueryCache();
    try {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      navigate("/", { replace: true });
    } catch {
      setSession(null);
      setUser(null);
      navigate("/", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      logger.info(`Auth state change: ${event}`);

      if (event === "INITIAL_SESSION") {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setIsLoading(false);
        return;
      }

      if (event === "TOKEN_REFRESHED") {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setIsLoading(false);
        return;
      }

      if (event === "SIGNED_IN") {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setIsLoading(false);
        invalidateAllQueries();
        return;
      }

      if (event === "SIGNED_OUT") {
        setSession(null);
        setUser(null);
        setIsLoading(false);
        clearQueryCache();
        return;
      }

      if (event === "USER_UPDATED") {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
      }
    });

    listenerRef.current = subscription;

    return () => {
      subscription.unsubscribe();
      listenerRef.current = null;
    };
  }, []);

  return {
    user,
    session,
    isLoading,
    isAuthenticated: !!session,
    signOut,
    refreshSession,
  };
}
