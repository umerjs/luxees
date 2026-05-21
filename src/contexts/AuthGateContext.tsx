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

interface AuthGateContextValue {
  gateStatus: AuthGateStatus;
  isGateLoading: boolean;
  refreshGate: () => Promise<void>;
}

const AuthGateContext = createContext<AuthGateContextValue | null>(null);

/** Only these auth events should trigger resolve-auth-gate (not TOKEN_REFRESHED). */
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

  const applyCachedGate = useCallback((token: string) => {
    if (gateCache.current?.token === token) {
      setGateStatus(gateCache.current.gate);
      setIsGateLoading(false);
      return true;
    }
    return false;
  }, []);

  const resolveGate = useCallback(async (currentSession: Session) => {
    if (resolveInFlight.current) return;
    resolveInFlight.current = true;
    // mark which token we're resolving so concurrent callers can be ignored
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

      if (errorMessage) {
        throw new Error(errorMessage);
      }

      const gate = parseGateStatus(data?.gate);
      const tokenFromResp = currentSession.access_token;

      gateCache.current = { token: tokenFromResp, gate };

      if (gateBlocks(gate)) {
        lastBlockingGate.current = gate;
      } else {
        lastBlockingGate.current = null;
        emailVerifyHandled.current = false;
      }

      if (gate === "email_verify" && !emailVerifyHandled.current) {
        emailVerifyHandled.current = true;
        const email = currentSession.user.email;
        if (email) {
          sessionStorage.setItem("luxees:pending-verify-email", email);
          try {
            await supabase.functions.invoke("send-email-verification", {
              body: { email },
            });
          } catch (sendErr) {
            logger.warn("send-email-verification failed during gate", sendErr);
          }
        }
        // We failed closed for this token — clear resolution markers
        resolvedForToken.current = null;
        gateCache.current = null;
        lastBlockingGate.current = "email_verify";
        await supabase.auth.signOut();
        setGateStatus("email_verify");
        return;
      }

      // Successful resolution for this token — record it so we don't re-resolve.
      setGateStatus(gate);
      resolvedForToken.current = tokenFromResp;
    } catch (err) {
      logger.warn("resolve-auth-gate failed — failing closed", err);
      gateCache.current = null;
      emailVerifyHandled.current = true;
      lastBlockingGate.current = "email_verify";
      await supabase.auth.signOut();
      setGateStatus("email_verify");
    } finally {
      resolveInFlight.current = false;
      resolvingToken.current = null;
      setIsGateLoading(false);
    }
  }, []);

  const refreshGate = useCallback(async () => {
    if (!session?.access_token) return;
    resolvedForToken.current = null;
    gateCache.current = null;
    emailVerifyHandled.current = false;
    await resolveGate(session);
  }, [session, resolveGate]);

  const runResolveIfNeeded = useCallback(
    (currentSession: Session) => {
      const token = currentSession.access_token;

      // If we already have a cached gate for this token, apply it.
      if (gateCache.current?.token === token) {
        applyCachedGate(token);
        return;
      }

      // If we've already fully resolved this token, apply cached gate if present
      if (resolvedForToken.current === token) {
        applyCachedGate(token);
        return;
      }

      // If a resolution for the same token is already in flight, do nothing.
      if (resolvingToken.current === token || resolveInFlight.current) {
        return;
      }

      // Start a new resolution for this token.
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
        emailVerifyHandled.current = false;
        resolveInFlight.current = false;
        setIsGateLoading(false);

        if (
          lastBlockingGate.current &&
          gateBlocks(lastBlockingGate.current)
        ) {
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

  useEffect(() => {
    if (authLoading) return;

    if (session?.access_token) {
      // Session restored — do not keep post-logout email_verify on route guards
      if (resolvedForToken.current !== session.access_token) {
        setGateStatus("loading");
        setIsGateLoading(true);
      }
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
  }, [authLoading, session?.access_token]);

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
  if (!ctx) {
    throw new Error("useAuthGate must be used within AuthGateProvider");
  }
  return ctx;
}
