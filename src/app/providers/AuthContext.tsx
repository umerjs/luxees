"use client";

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
import {
  invalidateAllQueries,
  clearQueryCache,
} from "@/shared/lib/queryClient";
import { invokeEdgeFunction } from "@/shared/lib/invokeEdgeFunction";
import {
  gateBlocks,
  parseGateStatus,
  type AuthGateStatus,
} from "@/features/auth/lib/authGate";
import { toast } from "sonner";

export type UserRole = "admin" | "employee" | "customer" | null;

const VALID_ROLES: ReadonlySet<string> = new Set([
  "admin",
  "employee",
  "customer",
]);

const STAFF_ROLES: ReadonlySet<string> = new Set([
  "employee",
  "delivery",
  "warehouse",
  "support",
  "product_manager",
  "content_creator",
]);

const VISIBILITY_THROTTLE_MS = 5 * 60 * 1000;

interface AuthState {
  user: User | null;
  session: Session | null;
  role: UserRole;
  rawRole: string | null;
  gateStatus: AuthGateStatus;
  isLoading: boolean;
  loadingMessage: string;
  isAdmin: boolean;
  isEmployee: boolean;
  isAuthenticated: boolean;
}

interface AuthContextType extends AuthState {
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshRole: () => Promise<void>;
  refreshGate: () => Promise<void>;
  isGateLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    role: null,
    rawRole: null,
    gateStatus: "loading",
    isLoading: true,
    loadingMessage: "Initializing session...",
    isAdmin: false,
    isEmployee: false,
    isAuthenticated: false,
  });

  const emailVerifyHandled = useRef(false);
  const authResolutionId = useRef(0);
  const lastVisibilityRefresh = useRef(0);
  const mountedRef = useRef(true);
  const initialSessionResolved = useRef(false);

  const fetchRole = async (
    userId: string,
  ): Promise<{ role: UserRole; rawRole: string | null }> => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role, active")
      .eq("user_id", userId);

    if (error) {
      logger.error("fetchRole: query failed", error);
      toast.error("Could not verify account permissions. Please refresh.");
      throw new Error(`Failed to fetch user role: ${error.message}`);
    }

    // A user can hold more than one row; ignore deactivated ones and pick the
    // most privileged role that is left.
    const activeRoles = (data ?? [])
      .filter((r) => r.active !== false)
      .map((r) => r.role as string);
    const rawRole =
      activeRoles.find((r) => r === "admin") ??
      activeRoles.find((r) => STAFF_ROLES.has(r)) ??
      activeRoles[0] ??
      null;

    if (rawRole && VALID_ROLES.has(rawRole)) {
      return { role: rawRole as UserRole, rawRole };
    }

    // Department roles (delivery, warehouse, …) are employees; the precise
    // role stays available as rawRole for permission checks.
    if (rawRole && STAFF_ROLES.has(rawRole)) {
      return { role: "employee", rawRole };
    }

    if (rawRole && rawRole !== "user") {
      logger.warn(
        `fetchRole: unrecognized role "${rawRole}" — falling back to "customer"`,
      );
    }

    return { role: "customer", rawRole };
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
      logger.error("resolve-auth-gate failed", err);
      toast.error("Service temporarily unavailable. Please try again.");
      return "error";
    }
  };

  const refreshRole = useCallback(async () => {
    if (!state.user) return;
    try {
      const { role, rawRole } = await fetchRole(state.user.id);
      setState((prev) => ({
        ...prev,
        role,
        rawRole,
        isAdmin: role === "admin",
        isEmployee: role === "employee" || role === "admin",
      }));
    } catch {
      // Error already toasted in fetchRole
    }
  }, [state.user]);

  const refreshGate = useCallback(async () => {
    if (!state.session) return;
    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      const gateStatus = await resolveGate(state.session);
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, gateStatus, isLoading: false }));
      }
    } catch {
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    }
  }, [state.session]);

  const handleAuthState = useCallback(async function handleAuthState(
    currentSession: Session | null,
  ) {
    const resolutionId = ++authResolutionId.current;

    if (!currentSession?.user) {
      setState({
        user: null,
        session: null,
        role: null,
        rawRole: null,
        gateStatus: "none",
        isLoading: false,
        loadingMessage: "",
        isAdmin: false,
        isEmployee: false,
        isAuthenticated: false,
      });
      emailVerifyHandled.current = false;
      return;
    }

    setState((prev) => ({
      ...prev,
      user: currentSession.user,
      session: currentSession,
      isLoading: true,
      loadingMessage: "Checking session...",
    }));

    let role: UserRole;
    let rawRole: string | null;
    let gateStatus: AuthGateStatus;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      setState((prev) => ({
        ...prev,
        loadingMessage: "Verifying role and gate...",
      }));

      const results = await Promise.race([
        Promise.all([
          fetchRole(currentSession.user.id),
          resolveGate(currentSession),
        ]),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error("Timed out resolving authentication state")),
            10000,
          );
        }),
      ]);

      if (!mountedRef.current || resolutionId !== authResolutionId.current) {
        return;
      }
      role = results[0].role;
      rawRole = results[0].rawRole;
      gateStatus = results[1];
    } catch (error) {
      if (!mountedRef.current || resolutionId !== authResolutionId.current) {
        return;
      }
      logger.error("Authentication state resolution failed", error);
      role = "customer";
      rawRole = null;
      gateStatus = "error";
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }

    if (!mountedRef.current || resolutionId !== authResolutionId.current) {
      return;
    }

    if (gateStatus === "email_verify" && !emailVerifyHandled.current) {
      emailVerifyHandled.current = true;
      const email = currentSession.user.email;
      if (email) {
        sessionStorage.setItem("luxees:pending-verify-email", email);
        supabase.functions
          .invoke("send-email-verification", { body: { email } })
          .catch((err) => logger.warn("send-email-verification failed", err));
      }
      try {
        setState((prev) => ({
          ...prev,
          loadingMessage: "Email verification required...",
        }));
        await supabase.auth.signOut();
      } catch (err) {
        logger.error("signOut during email_verify failed", err);
      } finally {
        if (mountedRef.current && resolutionId === authResolutionId.current) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            loadingMessage: "",
          }));
        }
      }
      return;
    }

    if (gateStatus === "none") {
      sessionStorage.setItem("auth_gate_passed", "true");
    }

    const gateLabels: Record<string, string> = {
      two_factor: "Two-factor authentication required",
      admin_verify: "Admin verification required",
      error: "Authentication error",
    };

    setState({
      user: currentSession.user,
      session: currentSession,
      role,
      rawRole,
      gateStatus,
      isLoading: false,
      loadingMessage: gateLabels[gateStatus] || "",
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
    const resolutionId = ++authResolutionId.current;
    clearQueryCache();
    emailVerifyHandled.current = false;
    try {
      await supabase.auth.signOut();
    } catch (err) {
      logger.error("Error signing out");
    }
    if (resolutionId === authResolutionId.current) {
      setState({
        user: null,
        session: null,
        role: null,
        rawRole: null,
        gateStatus: "none",
        isLoading: false,
        loadingMessage: "",
        isAdmin: false,
        isEmployee: false,
        isAuthenticated: false,
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const pendingGetSession = supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!initialSessionResolved.current) {
          initialSessionResolved.current = true;
          handleAuthState(session);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      logger.info(`Auth state change: ${event}`);

      if (event === "INITIAL_SESSION") {
        initialSessionResolved.current = true;
        handleAuthState(currentSession);
        return;
      }

      if (event === "SIGNED_OUT") {
        authResolutionId.current += 1;
        clearQueryCache();
        emailVerifyHandled.current = false;
        setState({
          user: null,
          session: null,
          role: null,
          rawRole: null,
          gateStatus: "none",
          isLoading: false,
          loadingMessage: "",
          isAdmin: false,
          isEmployee: false,
          isAuthenticated: false,
        });
      } else if (event === "SIGNED_IN") {
        invalidateAllQueries();
        handleAuthState(currentSession);
      } else if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        handleAuthState(currentSession);
      }
    });

    return () => {
      mountedRef.current = false;
      authResolutionId.current += 1;
      subscription.unsubscribe();
    };
  }, [handleAuthState]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const now = Date.now();
        if (now - lastVisibilityRefresh.current >= VISIBILITY_THROTTLE_MS) {
          lastVisibilityRefresh.current = now;
          void refreshSession();
        }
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
