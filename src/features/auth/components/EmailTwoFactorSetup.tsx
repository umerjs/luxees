import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription } from "@/shared/ui/card";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { toast } from "sonner";
import {
  Mail,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { Spinner } from "@/shared/ui/loading";
import { logger } from "@/shared/lib/logger";
import { invokeEdgeFunction } from "@/shared/lib/invokeEdgeFunction";
import { useAuth } from "@/app/providers/AuthContext";

export function EmailTwoFactorSetup() {
  const { session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [verificationStep, setVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [email, setEmail] = useState("");
  const [countdown, setCountdown] = useState(0);

  const check2FAStatus = useCallback(async () => {
    try {
      setChecking(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("No authenticated user");

      setEmail(user.email || "");

      const { data, errorMessage } = await invokeEdgeFunction(
        "check-2fa-status",
        {
          body: { userId: user.id },
          session,
        },
      );

      if (errorMessage) throw new Error(errorMessage);
      setIs2FAEnabled(!!data?.enabled);
    } catch (error: unknown) {
      logger.error("Error checking 2FA status", error);
      toast.error("Failed to check security status");
    } finally {
      setChecking(false);
    }
  }, [session]);

  useEffect(() => {
    check2FAStatus();
  }, [check2FAStatus]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleEnable2FA = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) throw new Error("No authenticated user");

      const { data, errorMessage } = await invokeEdgeFunction("send-2fa-code", {
        body: {
          userId: user.id,
          email: user.email,
          type: "enable",
        },
        session,
      });

      if (errorMessage || !data?.success) {
        throw new Error(errorMessage || "Failed to send verification code");
      }

      setVerificationStep(true);
      setCountdown(60);
      toast.success("Verification code sent to your email");
    } catch (error: unknown) {
      logger.error("Error enabling 2FA", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to send verification code",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndEnable = async () => {
    if (verificationCode.length !== 6) {
      toast.error("Please enter a valid 6-digit code");
      return;
    }

    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user");

      const { data: verifyData, errorMessage: verifyError } =
        await invokeEdgeFunction("verify-2fa-code", {
          body: { userId: user.id, code: verificationCode },
          session,
        });

      if (verifyError || !verifyData?.valid) {
        throw new Error(verifyError || "Invalid or expired verification code");
      }

      const { data: toggleData, errorMessage: toggleError } =
        await invokeEdgeFunction("toggle-2fa", {
          body: { userId: user.id, email: user.email, enabled: true },
          session,
        });

      if (toggleError || !toggleData?.success) {
        throw new Error(toggleError || "Failed to enable 2FA");
      }

      setIs2FAEnabled(true);
      setVerificationStep(false);
      setVerificationCode("");
      toast.success("Two-factor authentication enabled!");
    } catch (error: unknown) {
      logger.error("Error verifying 2FA code", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to verify code",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    if (
      !confirm(
        "Are you sure you want to disable 2FA? This will make your account less secure.",
      )
    )
      return;

    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("No authenticated user");

      const { data, errorMessage } = await invokeEdgeFunction("toggle-2fa", {
        body: { userId: user.id, email: user.email, enabled: false },
        session,
      });

      if (errorMessage || !data?.success) {
        throw new Error(errorMessage || "Failed to disable 2FA");
      }

      setIs2FAEnabled(false);
      toast.success("2FA has been disabled");
    } catch (error: unknown) {
      logger.error("Error disabling 2FA", error);
      toast.error("Failed to disable 2FA");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <Card className="border-border dark:border-border shadow-sm bg-background/50 backdrop-blur-sm rounded-2xl">
        <CardContent className="h-40 flex items-center justify-center">
          <Spinner />
        </CardContent>
      </Card>
    );
  }

  if (verificationStep) {
    return (
      <Card className="border-amber-100 dark:border-amber-900/30 bg-amber-50/10 dark:bg-amber-900/5 backdrop-blur-sm rounded-3xl overflow-hidden shadow-2xl shadow-amber-500/5">
        <CardContent className="p-8 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <KeyRound className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-display font-bold text-foreground">
                Verify Your Email
              </h3>
              <p className="text-sm text-muted-foreground">
                Security code sent to {email}
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex justify-center">
              <InputOTP
                maxLength={6}
                value={verificationCode}
                onChange={setVerificationCode}
              >
                <InputOTPGroup className="gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      className="w-12 h-14 text-xl border-border bg-white/60 dark:bg-background/60 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleVerifyAndEnable}
                disabled={loading || verificationCode.length !== 6}
                className="flex-1 h-12 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-amber-500/20"
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  "Verify & Enable"
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setVerificationStep(false)}
                disabled={loading}
                className="h-12 rounded-xl border-border font-semibold"
              >
                Cancel
              </Button>
            </div>

            <div className="text-center">
              <Button
                variant="ghost"
                onClick={handleEnable2FA}
                disabled={countdown > 0 || loading}
                className="text-xs font-semibold text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/10"
              >
                {countdown > 0
                  ? `Resend code in ${countdown}s`
                  : "Resend Verification Code"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={`rounded-3xl border-border shadow-2xl shadow-amber-500/5 overflow-hidden transition-all duration-300 ${is2FAEnabled ? "bg-emerald-50/5 dark:bg-emerald-950/5 border-emerald-100/50 dark:border-emerald-900/30" : "bg-white/80 dark:bg-background/60 backdrop-blur-2xl"}`}
    >
      <CardContent className="p-8">
        <div className="flex flex-col md:flex-row md:items-start gap-6">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-colors ${is2FAEnabled ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400" : "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"}`}
          >
            {is2FAEnabled ? (
              <CheckCircle2 className="h-7 w-7" />
            ) : (
              <Shield className="h-7 w-7" />
            )}
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-display font-bold text-foreground flex items-center gap-3">
                  Email Two-Factor Authentication
                  {is2FAEnabled && (
                    <span className="text-[10px] font-bold uppercase tracking-widest bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                      Enabled
                    </span>
                  )}
                </h3>
                <CardDescription className="mt-2 text-muted-foreground text-sm leading-relaxed">
                  {is2FAEnabled
                    ? "Your account is prioritized with an extra layer of protection using your primary email address."
                    : "Add an essential layer of security by requiring a unique verification code sent to your email whenever you sign in."}
                </CardDescription>
              </div>
            </div>

            {is2FAEnabled && (
              <div className="p-4 bg-white/50 dark:bg-card/50 rounded-2xl border border-border dark:border-border flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600">
                  <Mail className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium text-foreground dark:text-muted-foreground">
                  {email}
                </span>
              </div>
            )}

            <div className="pt-2">
              {is2FAEnabled ? (
                <Button
                  variant="outline"
                  onClick={handleDisable2FA}
                  disabled={loading}
                  className="h-11 px-6 rounded-xl border-red-200 dark:border-red-900/50 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 font-semibold transition-all"
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Disable 2FA Protection
                </Button>
              ) : (
                <Button
                  onClick={handleEnable2FA}
                  disabled={loading}
                  className="h-11 px-6 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95"
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Shield className="mr-2 h-4 w-4" />
                  )}
                  Setup 2FA Now
                </Button>
              )}
            </div>
          </div>
        </div>

        {!is2FAEnabled && (
          <div className="mt-8 flex items-start gap-4 p-4 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl border border-amber-100 dark:border-amber-900/30">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-amber-900 dark:text-amber-100">
                Recommended Security Upgrade
              </p>
              <p className="text-sm text-amber-700/80 dark:text-amber-300/80">
                Accounts with two-factor authentication enabled are 99.9% more
                secure against automated attacks.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
