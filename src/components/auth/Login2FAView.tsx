import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { KeyRound, Loader2, ArrowRight, RefreshCw, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthGate } from "@/contexts/AuthGateContext";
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
  const { session } = useAuth();
  const { refreshGate } = useAuthGate();
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(60);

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

  const handleVerify = async () => {
    if (otp.length !== 6) {
      toast.error("Please enter the 6-digit code");
      return;
    }

    setVerifying(true);
    try {
      const { data, errorMessage } = await invokeEdgeFunction(
        "verify-2fa-code",
        {
          body: { userId, code: otp },
          session,
        },
      );

      if (errorMessage || !data?.valid) {
        const message =
          typeof errorMessage === "string"
            ? errorMessage
            : typeof data?.error === "string"
              ? data.error
              : "Invalid or expired verification code";

        toast.error(message);
        return;
      }

      // Update last_email_verified_at to prevent periodic re-verification
      await supabase
        .from("profiles")
        .update({ last_email_verified_at: new Date().toISOString() })
        .eq("id", userId);

      const sentKey = `luxees:2fa-sent:${userId}:${session?.user?.last_sign_in_at ?? "unknown"}`;
      sessionStorage.removeItem(sentKey);
      await refreshGate();
      toast.success("Identity verified successfully!");
      onVerified();
    } catch (error: any) {
      toast.error("Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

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
        <div className="flex justify-center">
          <InputOTP
            maxLength={6}
            value={otp}
            onChange={(value) => setOtp(value)}
          >
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot
                  key={i}
                  index={i}
                  className="w-12 h-14 text-xl border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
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
