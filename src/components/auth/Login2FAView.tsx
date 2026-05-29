import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { KeyRound, Loader2, ArrowRight, RefreshCw, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useAuth } from "@/contexts/AuthContext";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { toast } from "sonner";

interface Login2FAViewProps {
  email: string;
  userId: string;
  onVerified: () => void;
  onCancel: () => void;
}

export const Login2FAView = ({
  email,
  userId,
  onVerified,
  onCancel,
}: Login2FAViewProps) => {
  const { session, refreshGate, refreshSession } = useAuth();
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const verifyingRef = useRef(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleResend = async () => {
    if (countdown > 0 || resending) return;

    setResending(true);
    try {
      const { data, errorMessage } = await invokeEdgeFunction("send-2fa-code", {
        body: { userId, email, type: "login" },
        session,
      });

      if (errorMessage || !data?.success) {
        throw new Error(errorMessage || "Failed to resend code");
      }

      toast.success("Verification code resent!");
      setCountdown(60);
      setOtp("");
    } catch (error: any) {
      toast.error(error.message || "Failed to resend code");
    } finally {
      setResending(false);
    }
  };

  const handleVerify = useCallback(async () => {
    const code = otp;

    if (code.length !== 6) {
      toast.error("Please enter the 6-digit code");
      return;
    }

    if (verifyingRef.current) return;

    verifyingRef.current = true;
    setVerifying(true);
    setVerifyError(null);
    try {
      const { data, errorMessage } = await invokeEdgeFunction(
        "verify-2fa-code",
        {
          body: { userId, code },
          session,
        },
      );

      if (errorMessage || !data?.valid) {
        const errorCode =
          data && typeof data === "object" && "code" in data
            ? String((data as { code?: unknown }).code)
            : "";
        const rawMessage =
          typeof errorMessage === "string"
            ? errorMessage
            : typeof data?.error === "string"
              ? data.error
              : "Verification failed. Please try again.";

        const lowerMsg = rawMessage.toLowerCase();
        let message: string;

        if (
          errorCode === "err_rate_limit" ||
          lowerMsg.includes("attempts") ||
          lowerMsg.includes("rate limit")
        ) {
          message = "Too many attempts. Please wait before trying again.";
        } else if (
          errorCode === "err_no_code" ||
          errorCode === "err_fetch_codes" ||
          lowerMsg.includes("expired")
        ) {
          message = "Code has expired. Please request a new one.";
        } else if (
          errorCode === "err_otp_mismatch" ||
          lowerMsg.includes("incorrect") ||
          lowerMsg.includes("mismatch")
        ) {
          message = "Incorrect code. Please try again.";
        } else if (
          errorCode === "err_update_code"
        ) {
          message = "Something went wrong. Please try entering the code again.";
        } else if (
          errorCode === "err_set_gate"
        ) {
          message = "Verification succeeded but we couldn't update your session. Please sign in again.";
        } else if (
          errorCode === "err_no_table" ||
          errorCode === "err_env" ||
          errorCode === "err_unhandled"
        ) {
          message = "A system error occurred. Please try again or contact support.";
        } else {
          message = "Verification failed. Please try again.";
        }

        setVerifyError(message);
        setOtp("");

        setTimeout(() => {
          const firstInput = document.querySelector(
            'input[data-input-otp="true"], input[data-input-otp]',
          ) as HTMLInputElement;
          if (firstInput) firstInput.focus();
        }, 50);
        return;
      }

      const sentKey = `luxees:2fa-sent:${userId}:${session?.user?.last_sign_in_at ?? "unknown"}`;
      sessionStorage.removeItem(sentKey);

      // Refresh session first, then gate, to avoid race conditions
      await refreshSession();
      await refreshGate();

      toast.success("Identity verified successfully!");
      onVerified();
    } catch (error: any) {
      setVerifyError("Verification failed. Please try again.");
      setOtp("");
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }, [otp, userId, session, refreshSession, refreshGate, onVerified]);

  const handleOtpChange = useCallback((value: string) => {
    const numericValue = value.replace(/\D/g, "");
    setOtp(numericValue);
    setVerifyError(null);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="text-center space-y-6"
    >
      <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/15 rounded-full shadow-sm">
        <KeyRound className="h-10 w-10 text-primary" />
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-display font-bold text-foreground">
          Security Verification
        </h2>
        <p className="text-muted-foreground">
          Enter the 6-digit verification code sent to
        </p>
        <p className="font-semibold text-primary bg-primary/10 px-4 py-2 rounded-lg inline-block">
          {email}
        </p>
      </div>

      <div className="space-y-4 pt-2">
        <div className="flex flex-col items-center gap-2">
          <InputOTP
            maxLength={6}
            value={otp}
            disabled={verifying}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            onChange={handleOtpChange}
          >
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot
                  key={i}
                  index={i}
                  className="w-12 h-14 text-xl border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          {verifyError && (
            <p className="text-sm font-medium text-destructive mt-1">
              {verifyError}
            </p>
          )}
        </div>

        <Button
          onClick={handleVerify}
          disabled={otp.length !== 6 || verifying}
          className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl shadow-sm transition-all duration-200 active:scale-[0.98]"
        >
          {verifying ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              Verify Identity
              <ArrowRight className="ml-2 h-5 w-5" />
            </>
          )}
        </Button>

        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            onClick={handleResend}
            disabled={countdown > 0 || resending}
            className="text-primary hover:text-primary/80 hover:bg-primary/10"
          >
            {resending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
          </Button>

          <Button
            variant="ghost"
            onClick={onCancel}
            className="text-muted-foreground hover:text-foreground hover:bg-accent"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Cancel & Sign Out
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
