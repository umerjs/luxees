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
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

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
      const { error } = await supabase.functions.invoke("send-2fa-code", {
        body: { userId, email, type: "login" },
      });

      if (error) throw error;

      toast.success("Verification code resent!");
      setCountdown(60);
      setOtp("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to resend code"));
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
      const { data, error } = await supabase.functions.invoke(
        "verify-2fa-code",
        {
          body: { userId, code: otp },
        },
      );

      if (error || !data?.valid) {
        toast.error(data?.error || "Invalid or expired verification code");
        return;
      }

      // Update last_email_verified_at to prevent periodic re-verification
      await supabase
        .from('profiles')
        .update({ last_email_verified_at: new Date().toISOString() })
        .eq('id', userId);

      toast.success("Identity verified successfully!");
      onVerified();
    } catch (error) {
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
      <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-600 to-slate-800 rounded-full shadow-lg shadow-amber-500/30">
        <KeyRound className="h-10 w-10 text-white" />
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
          Security Verification
        </h2>
        <p className="text-slate-500">
          Enter the 6-digit verification code sent to
        </p>
        <p className="font-semibold text-amber-700 bg-amber-50 dark:bg-amber-900/20 px-4 py-2 rounded-lg inline-block">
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
                  className="w-12 h-14 text-xl border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        <Button
          onClick={handleVerify}
          disabled={otp.length !== 6 || verifying}
          className="w-full h-12 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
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
            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/10"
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
            className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Cancel & Sign Out
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
