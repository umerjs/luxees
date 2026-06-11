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
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { invalidateAllQueries, clearQueryCache } from "@/shared/lib/queryClient";
import { invokeEdgeFunction } from "@/shared/lib/invokeEdgeFunction";
import {
  gateBlocks,
  parseGateStatus,
  type AuthGateStatus,
} from "@/features/auth/lib/authGate";

export type UserRole = "admin" | "employee" | "customer" | null;

interface AuthState {
  user: User | null;
  session: Session | null;
  role: UserRole;
  gateStatus: AuthGateStatus;
  isLoading: boolean;
  isAdmin: boolean;
  isEmployee: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshRole: () => Promise<void>;
  refreshGate: () => Promise<void>;
  isGateLoading: boolean; // Alias for Auth.tsx
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    role: null,
    gateStatus: "loading",
    isLoading: true,
    isAdmin: false,
    isEmployee: false,
    isAuthenticated: false,
  });

  const emailVerifyHandled = useRef(false);
  const hasInitialized = useRef(false);
  const resolvingToken = useRef<string | null>(null);

  const fetchRole = async (userId: string): Promise<UserRole> => {
    try {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();
      return (data?.role as UserRole) ?? "customer";
    } catch {
      return "customer";
    }
  };

  const resolveGate = async (
    currentSession: Session | null,
  ): Promise<AuthGateStatus> => {
    if (!currentSession) return "none";
    try {
      const { data, errorMessage } = await invokeEdgeFunction<{
        gate?: string;
        success?: boolean;
      }>("resolve-auth-gate", {
        body: {},
        session: currentSession,
      });

      if (errorMessage) throw new Error(errorMessage);
      return parseGateStatus(data?.gate);
    } catch (err) {
      logger.warn("resolve-auth-gate failed", err);
      return "email_verify"; // Fail closed on error
    }
  };

  const refreshRole = useCallback(async () => {
    if (!state.user) return;
    const role = await fetchRole(state.user.id);
    setState((prev) => ({
      ...prev,
      role,
      isAdmin: role === "admin",
      isEmployee: role === "employee" || role === "admin",
    }));
  }, [state.user]);

  const refreshGate = useCallback(async () => {
    if (!state.session) return;
    setState((prev) => ({ ...prev, isLoading: true }));
    const gateStatus = await resolveGate(state.session);
    setState((prev) => ({ ...prev, gateStatus, isLoading: false }));
  }, [state.session]);

  const handleAuthState = useCallback(async function handleAuthState(currentSession: Session | null) {
    if (!currentSession?.user) {
      setState({
        user: null,
        session: null,
        role: null,
        gateStatus: "none",
        isLoading: false,
        isAdmin: false,
        isEmployee: false,
        isAuthenticated: false,
      });
      emailVerifyHandled.current = false;
      return;
    }

    const token = currentSession.access_token;
    resolvingToken.current = token;

    // Always keep isLoading=true until gate resolves so RouteGuard doesn't redirect early
    setState((prev) => ({
      ...prev,
      user: currentSession.user,
      session: currentSession,
      isLoading: true,
    }));

    const [role, gateStatus] = await Promise.all([
      fetchRole(currentSession.user.id),
      resolveGate(currentSession),
    ]);

    // Handle side-effects for email_verify
    if (gateStatus === "email_verify" && !emailVerifyHandled.current) {
      emailVerifyHandled.current = true;
      const email = currentSession.user.email;
      if (email) {
        sessionStorage.setItem("luxees:pending-verify-email", email);
        supabase.functions
          .invoke("send-email-verification", { body: { email } })
          .catch((err) =>
            logger.warn("send-email-verification failed", err),
          );
      }
      await supabase.auth.signOut();
      return;
    }

    if (gateStatus === "none") {
      sessionStorage.setItem("auth_gate_passed", "true");
    }

    setState({
      user: currentSession.user,
      session: currentSession,
      role,
      gateStatus,
      isLoading: false,
      isAdmin: role === "admin",
      isEmployee: role === "employee" || role === "admin",
      isAuthenticated: true,
    });
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        logger.warn("Session refresh failed", error.message);
        return;
      }
      if (data.session) {
        handleAuthState(data.session);
      }
    } catch (err) {
      logger.warn("Session refresh exception");
    }
  }, [handleAuthState]);

  const signOut = useCallback(async () => {
    clearQueryCache();
    emailVerifyHandled.current = false;
    try {
      await supabase.auth.signOut();
    } catch (err) {
      logger.error("Error signing out");
    }
    setState({
      user: null,
      session: null,
      role: null,
      gateStatus: "none",
      isLoading: false,
      isAdmin: false,
      isEmployee: false,
      isAuthenticated: false,
    });
  }, []);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      handleAuthState(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      logger.info(`Auth state change: ${event}`);

      if (event === "SIGNED_OUT") {
        clearQueryCache();
        emailVerifyHandled.current = false;
        setState({
          user: null,
          session: null,
          role: null,
          gateStatus: "none",
          isLoading: false,
          isAdmin: false,
          isEmployee: false,
          isAuthenticated: false,
        });
      } else if (event === "SIGNED_IN") {
        invalidateAllQueries();
        handleAuthState(currentSession);
      } else if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        handleAuthState(currentSession);
      } else if (event === "USER_UPDATED") {
        handleAuthState(currentSession);
      }
    });

    return () => subscription.unsubscribe();
  }, [handleAuthState]);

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
    ...state,
    signOut,
    refreshSession,
    refreshRole,
    refreshGate,
    isGateLoading: state.isLoading,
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
