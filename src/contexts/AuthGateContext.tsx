// src/contexts/AuthGateContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import {
  gateBlocks,
  parseGateStatus,
  type AuthGateStatus,
} from "@/lib/authGate";
import { logger } from "@/lib/logger";

const AUTH_GATE_PASSED_KEY = "auth_gate_passed";

interface AuthGateContextValue {
  gateStatus: AuthGateStatus;
  isGateLoading: boolean;
  refreshGate: () => Promise<void>;
}

const AuthGateContext = createContext<AuthGateContextValue | null>(null);

const GATE_RESOLVE_EVENTS = new Set(["INITIAL_SESSION", "SIGNED_IN"]);

export function AuthGateProvider({ children }: { children: ReactNode }) {
  const { session, isLoading: authLoading } = useAuth();
  const [gateStatus, setGateStatus] = useState<AuthGateStatus>("loading");
  const [isGateLoading, setIsGateLoading] = useState(true);
  const lastBlockingGate = useRef<AuthGateStatus | null>(null);
  const resolvedForToken = useRef<string | null>(null);
  const gateCache = useRef<{ token: string; gate: AuthGateStatus } | null>(
    null,
  );
  const resolvingToken = useRef<string | null>(null);
  const emailVerifyHandled = useRef(false);
  const resolveInFlight = useRef(false);
  const resolveRequestId = useRef(0);

  const applyCachedGate = useCallback((token: string) => {
    if (gateCache.current?.token === token) {
      setGateStatus(gateCache.current.gate);
      setIsGateLoading(false);
      return true;
    }
    return false;
  }, []);

  // ─── Pure resolver — NO side effects (no signOut, no email send) ───────────
  const resolveGate = useCallback(
    async (currentSession: Session, force = false) => {
      if (resolveInFlight.current && !force) return;
      resolveInFlight.current = true;

      const reqId = ++resolveRequestId.current;
      const token = currentSession.access_token;
      resolvingToken.current = token;
      setIsGateLoading(true);
      setGateStatus("loading");

      try {
        const { data, errorMessage } = await invokeEdgeFunction<{
          gate?: string;
          success?: boolean;
        }>("resolve-auth-gate", {
          body: {},
          session: currentSession,
        });

        if (errorMessage) throw new Error(errorMessage);

        if (reqId !== resolveRequestId.current) return;

        const gate = parseGateStatus(data?.gate);

        gateCache.current = { token, gate };

        if (gateBlocks(gate)) {
          lastBlockingGate.current = gate;
        } else {
          lastBlockingGate.current = null;
          // Gate cleared — safe to reset so the side-effect fires again if
          // the user ever hits email_verify in a future session.
          emailVerifyHandled.current = false;
        }

        // Always mark resolved — prevents re-resolution on the same token.
        resolvedForToken.current = token;
        setGateStatus(gate);
      } catch (err) {
        if (reqId !== resolveRequestId.current) return;
        logger.warn("resolve-auth-gate failed — failing closed", err);
        gateCache.current = null;
        lastBlockingGate.current = "email_verify";
        // Do NOT set resolvedForToken — allows retry on next auth event.
        // Do NOT call signOut here — the side-effect useEffect below handles it.
        setGateStatus("email_verify");
      } finally {
        if (reqId === resolveRequestId.current) {
          resolveInFlight.current = false;
          resolvingToken.current = null;
          setIsGateLoading(false);
        }
      }
    },
    [],
  );

  const refreshGate = useCallback(async () => {
    if (!session?.access_token) return;
    resolvedForToken.current = null;
    gateCache.current = null;
    emailVerifyHandled.current = false;
    await resolveGate(session, true);
  }, [session, resolveGate]);

  // ─── Side-effect: signOut + send email when gate = email_verify ────────────
  // Decoupled from resolveGate to break the signOut → SIGNED_OUT → reset loop.
  //
  // Fires only when ALL three are true:
  //   1. gate just became email_verify
  //   2. we haven't handled it yet for this session
  //   3. the user is still signed in (session exists)
  useEffect(() => {
    if (gateStatus !== "email_verify") return;
    if (emailVerifyHandled.current) return;
    if (!session?.access_token) return;

    // Set flag BEFORE async work so concurrent renders don't double-fire.
    emailVerifyHandled.current = true;

    const email = session.user?.email;
    if (email) {
      sessionStorage.setItem("luxees:pending-verify-email", email);
      supabase.functions
        .invoke("send-email-verification", { body: { email } })
        .catch((err) =>
          logger.warn("send-email-verification failed during gate", err),
        );
    }

    supabase.auth
      .signOut()
      .catch((err) =>
        logger.warn("signOut failed during email_verify gate", err),
      );
  }, [gateStatus, session, session?.access_token]);

  // ─── Persist gate-passed state across navigations ─────────────────────────
  useEffect(() => {
    if (gateStatus === "none") {
      sessionStorage.setItem(AUTH_GATE_PASSED_KEY, "true");
    }
  }, [gateStatus]);

  // ─── Auth state change subscription ───────────────────────────────────────
  const runResolveIfNeeded = useCallback(
    (currentSession: Session) => {
      const token = currentSession.access_token;

      if (gateCache.current?.token === token) {
        applyCachedGate(token);
        return;
      }

      if (resolvedForToken.current === token) {
        const applied = applyCachedGate(token);
        if (applied) return;
      }

      if (resolvingToken.current === token || resolveInFlight.current) {
        return;
      }

      void resolveGate(currentSession);
    },
    [applyCachedGate, resolveGate],
  );

  useEffect(() => {
    if (authLoading) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (event === "SIGNED_OUT") {
        resolvedForToken.current = null;
        gateCache.current = null;
        resolveInFlight.current = false;
        sessionStorage.removeItem(AUTH_GATE_PASSED_KEY);
        // ✅ FIX: Do NOT reset emailVerifyHandled here.
        // The old code had: emailVerifyHandled.current = false
        // That reset caused the loop: every re-login re-triggered signOut.
        setIsGateLoading(false);

        if (lastBlockingGate.current && gateBlocks(lastBlockingGate.current)) {
          setGateStatus(lastBlockingGate.current);
        } else {
          setGateStatus("loading");
          lastBlockingGate.current = null;
        }
        return;
      }

      if (!GATE_RESOLVE_EVENTS.has(event) || !currentSession?.access_token) {
        return;
      }

      runResolveIfNeeded(currentSession);
    });

    return () => subscription.unsubscribe();
  }, [authLoading, runResolveIfNeeded]);

  // ─── Session-sync effect ───────────────────────────────────────────────────
  // Triggers gate resolution when the session token changes (including token refresh).
  // Previously this only set gateStatus="loading" without resolving, causing
  // Protected routes to show PageLoader indefinitely after token refresh.
  useEffect(() => {
    if (authLoading) return;

    if (session?.access_token) {
      runResolveIfNeeded(session);
      return;
    }

    resolvedForToken.current = null;
    gateCache.current = null;
    setIsGateLoading(false);

    if (lastBlockingGate.current && gateBlocks(lastBlockingGate.current)) {
      setGateStatus(lastBlockingGate.current);
    } else {
      setGateStatus("loading");
    }
  }, [authLoading, session, session?.access_token, runResolveIfNeeded]);

  return (
    <AuthGateContext.Provider
      value={{ gateStatus, isGateLoading, refreshGate }}
    >
      {children}
    </AuthGateContext.Provider>
  );
}

export function useAuthGate() {
  const ctx = useContext(AuthGateContext);
  if (!ctx) throw new Error("useAuthGate must be used within AuthGateProvider");
  return ctx;
}
