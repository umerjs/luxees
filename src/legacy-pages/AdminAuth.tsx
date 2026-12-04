"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { toast } from "sonner";
import {
  Shield,
  Lock,
  Mail,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  KeyRound,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { logger } from "@/shared/lib/logger";
import { adminSignInSchema } from "@/shared/lib/validation/schemas";

const ROUTES = {
  ADMIN: "/admin",
} as const;

const ROLES = {
  ADMIN: "admin",
} as const;

const ERROR_MESSAGES = {
  NO_SESSION: "Failed to initialize secure session",
  ACCESS_DENIED: "Administrative privileges required for this area",
  UNEXPECTED: "Security system encountered an unexpected error",
  INVALID_EMAIL: "Please provide a valid administrative email",
  INVALID_PASSWORD: "Password hash is required",
  NETWORK_ERROR: "Protocol error: Connection lost",
  TOO_MANY_ATTEMPTS: "Security lockout: Too many failed attempts",
  INVALID_CREDENTIALS: "Authentication failed: Invalid credentials",
  EMAIL_NOT_CONFIRMED: "Identity verify: Email not confirmed",
} as const;

const getAuthErrorMessage = (error: unknown): string => {
  if (!error) return ERROR_MESSAGES.INVALID_CREDENTIALS;
  const authError = error as {
    message?: string;
    name?: string;
    status?: number;
  };
  if (authError.message?.includes("Email not confirmed"))
    return ERROR_MESSAGES.EMAIL_NOT_CONFIRMED;
  if (
    authError.message?.includes("network") ||
    authError.name === "NetworkError"
  )
    return ERROR_MESSAGES.NETWORK_ERROR;
  if (authError.status === 429) return ERROR_MESSAGES.TOO_MANY_ATTEMPTS;
  return ERROR_MESSAGES.INVALID_CREDENTIALS;
};

const RATE_LIMIT = {
  MAX_ATTEMPTS: 3,
  BASE_BLOCK_MS: 5000,
  MAX_BLOCK_MS: 300000,
} as const;

export default function AdminAuth() {
  const router = useRouter();
  const navigate = useCallback(
    (path: string, opts?: { replace?: boolean }) =>
      opts?.replace ? router.replace(path) : router.push(path),
    [router],
  );
  const { isAdmin, isLoading: checkingSession, refreshSession } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const isMountedRef = useRef(true);
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const storedAttempts = sessionStorage.getItem("admin_login_attempts");
    if (storedAttempts) setLoginAttempts(parseInt(storedAttempts, 10) || 0);
    const storedBlocked = sessionStorage.getItem("admin_blocked_until");
    if (storedBlocked) setBlockedUntil(parseInt(storedBlocked, 10) || null);
  }, []);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  useEffect(() => {
    sessionStorage.setItem("admin_login_attempts", loginAttempts.toString());
    if (blockedUntil) {
      sessionStorage.setItem("admin_blocked_until", blockedUntil.toString());
    } else {
      sessionStorage.removeItem("admin_blocked_until");
    }
  }, [loginAttempts, blockedUntil]);

  useEffect(() => {
    if (!blockedUntil || Date.now() >= blockedUntil) {
      setRemainingSeconds(0);
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.ceil((blockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        setBlockedUntil(null);
        setRemainingSeconds(0);
        sessionStorage.removeItem("admin_blocked_until");
      } else {
        setRemainingSeconds(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [blockedUntil]);

  useEffect(() => {
    if (!checkingSession && isAdmin) {
      navigate(ROUTES.ADMIN, { replace: true });
    }
  }, [isAdmin, checkingSession, navigate]);

  const isBlocked = useMemo(() => {
    if (!blockedUntil) return false;
    return Date.now() < blockedUntil;
  }, [blockedUntil]);

  const handleLogin = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      setErrors({});
      if (!isMountedRef.current) return;

      if (isBlocked) {
        toast.error(`Security Lockout: Please wait ${remainingSeconds}s`);
        return;
      }

      const validation = adminSignInSchema.safeParse({ email, password });
      if (!validation.success) {
        const fieldErrors: Record<string, string> = {};
        validation.error.issues.forEach((issue) => {
          const field = issue.path[0] as string;
          fieldErrors[field] = issue.message;
        });
        setErrors(fieldErrors);
        return;
      }

      setLoading(true);
      try {
        const { data: authData, error: authError } =
          await supabase.auth.signInWithPassword({
            email: validation.data.email,
            password: validation.data.password,
          });

        if (!isMountedRef.current) return;

        if (authError) {
          const newAttempts = loginAttempts + 1;
          setLoginAttempts(newAttempts);
          if (newAttempts >= RATE_LIMIT.MAX_ATTEMPTS) {
            const blockDuration = Math.min(
              Math.pow(2, newAttempts - RATE_LIMIT.MAX_ATTEMPTS) *
                RATE_LIMIT.BASE_BLOCK_MS,
              RATE_LIMIT.MAX_BLOCK_MS,
            );
            setBlockedUntil(Date.now() + blockDuration);
          }
          toast.error(getAuthErrorMessage(authError));
          return;
        }

        const { data: userRoles, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", authData.session.user.id)
          .eq("role", ROLES.ADMIN)
          .maybeSingle();

        if (!isMountedRef.current) return;

        if (roleError || !userRoles) {
          await supabase.auth.signOut();
          setLoginAttempts((prev) => prev + 1);
          toast.error(ERROR_MESSAGES.ACCESS_DENIED);
          return;
        }

        setLoginAttempts(0);
        setBlockedUntil(null);
        toast.success("Security Clearance: Welcome to Admin Command");

        if (typeof refreshSession === "function") await refreshSession();
        navigate(ROUTES.ADMIN, { replace: true });
      } catch (error) {
        toast.error(ERROR_MESSAGES.UNEXPECTED);
      } finally {
        if (isMountedRef.current) setLoading(false);
      }
    },
    [
      email,
      password,
      navigate,
      refreshSession,
      loginAttempts,
      isBlocked,
      remainingSeconds,
    ],
  );

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <Loader2 className="h-10 w-10 animate-spin text-amber-500 mx-auto mb-4" />
          <p className="text-muted-foreground font-medium tracking-wide">
            Syncing Secure Session...
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted relative overflow-hidden px-4">
      {/* Grid Pattern Background */}
      <div className="absolute inset-0 z-0 opacity-20 mask-[radial-gradientellipse_at_center,black_70%,transparent_100%)]">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-position-[40px_40px]" />
      </div>

      {/* Decorative Orbs */}
      <div className="absolute top-1/4 left-1/4 w-125 h-125 bg-amber-500/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-100 h-100 bg-muted/10 rounded-full blur-[100px] animate-pulse delay-1000" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="bg-primary text-primary-foreground/80 backdrop-blur-2xl rounded-4xl p-10 border border-border shadow-2xl shadow-black/50 overflow-hidden group">
          {/* Top Accents */}
          <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-amber-500 to-transparent opacity-50" />

          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-linear-to-br from-amber-600 to-slate-800 rounded-3xl mb-6 shadow-xl shadow-amber-500/20 group-hover:scale-110 transition-transform duration-500">
              <Shield className="h-10 w-10 text-white" />
            </div>

            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="h-px w-8 bg-muted" />
              <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-400">
                Admin Command
              </span>
              <div className="h-px w-8 bg-muted" />
            </div>

            <h1 className="text-3xl font-display font-bold text-white mb-2">
              Restricted Area
            </h1>
            <p className="text-muted-foreground text-sm">
              Provide credentials for administrative sync
            </p>
          </div>

          {/* Verification Shield Notice */}
          <div className="mb-8 p-4 bg-muted/50 border border-border rounded-2xl flex items-start gap-4">
            <div className="p-2 bg-amber-500/10 rounded-xl text-amber-500">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-muted-foreground">
                Identity Guard Active
              </p>
              <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                System monitoring enabled. IP & session metrics being recorded
                for security audit.
              </p>
            </div>
          </div>

          {isBlocked && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mb-8 p-4 bg-red-950/30 border border-red-900/50 rounded-2xl flex items-center gap-4"
            >
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
              <p className="text-xs font-bold text-red-200">
                Security Lockout: Retry in {remainingSeconds}s
              </p>
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">
                Admin Identity
              </Label>
              <div className="relative group/input">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within/input:text-amber-500 transition-colors" />
                <Input
                  ref={emailInputRef}
                  type="email"
                  placeholder="admin.key@luxee.pk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`h-14 bg-muted border-border text-white placeholder:text-foreground rounded-2xl pl-12 focus:ring-2 focus:ring-amber-500/20 ${errors.email ? "border-red-900/50 ring-1 ring-red-900/20" : ""}`}
                  disabled={loading || isBlocked}
                  required
                />
              </div>
              {errors.email && (
                <p className="text-[10px] font-bold text-red-500 ml-1">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">
                Access Pass
              </Label>
              <div className="relative group/input">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within/input:text-amber-500 transition-colors" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`h-14 bg-muted border-border text-white placeholder:text-foreground rounded-2xl pl-12 pr-12 focus:ring-2 focus:ring-amber-500/20 ${errors.password ? "border-red-900/50 ring-1 ring-red-900/20" : ""}`}
                  disabled={loading || isBlocked}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[10px] font-bold text-red-500 ml-1">
                  {errors.password}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-xl shadow-amber-500/20 transition-all active:scale-[0.98] disabled:opacity-50"
              disabled={loading || isBlocked}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isBlocked ? (
                <span className="flex items-center gap-2">
                  <Lock className="h-4 w-4" /> Locked
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Authorize Access <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </form>

          <div className="mt-10 pt-6 border-t border-border/50 text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-foreground">
              Luxee Integrated Security System
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
