import { useState, useEffect, useCallback } from "react";
import { Loader2, Smartphone, RefreshCw, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";

interface PhoneOtpModalProps {
  open: boolean;
  phone: string;
  isVerifying: boolean;
  resendCooldown: number;
  error: string | null;
  onVerify: (code: string) => void;
  onResend: () => void;
  onClose: () => void;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 6) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 5)}XXXXXX`;
  }
  return phone;
}

export const PhoneOtpModal = ({
  open,
  phone,
  isVerifying,
  resendCooldown,
  error,
  onVerify,
  onResend,
  onClose,
}: PhoneOtpModalProps) => {
  const [otp, setOtp] = useState("");

  useEffect(() => {
    if (!open) {
      setOtp("");
    }
  }, [open]);

  const handleOtpChange = useCallback((value: string) => {
    setOtp(value.replace(/\D/g, ""));
  }, []);

  const handleVerify = useCallback(() => {
    if (otp.length === 6) {
      onVerify(otp);
    }
  }, [otp, onVerify]);

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center sm:text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 mb-4">
            <Smartphone className="h-6 w-6 text-amber-600" />
          </div>
          <DialogTitle className="text-lg font-semibold">
            Verify your phone number
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            We sent a 6-digit code to
          </DialogDescription>
          <p className="font-semibold text-foreground text-sm">
            {phone ? `+${phone.replace(/^\+/, "")}` : ""}
          </p>
          {phone && (
            <p className="text-xs text-muted-foreground">
              ({maskPhone(phone)})
            </p>
          )}
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <InputOTP
              maxLength={6}
              value={otp}
              disabled={isVerifying}
              pattern={REGEXP_ONLY_DIGITS}
              inputMode="numeric"
              onChange={handleOtpChange}
              onComplete={handleVerify}
              aria-label="Enter your 6-digit phone verification code"
            >
              <InputOTPGroup className="gap-2">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot
                    key={i}
                    index={i}
                    className={`h-12 w-10 text-lg border-border bg-background focus:border-amber-500 focus:ring-1 focus:ring-amber-500 disabled:opacity-50 ${error ? "border-destructive" : ""}`}
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {error && (
              <p
                role="alert"
                aria-live="polite"
                className="text-sm font-medium text-destructive text-center"
              >
                {error}
              </p>
            )}
          </div>

          <Button
            onClick={handleVerify}
            disabled={otp.length !== 6 || isVerifying}
            className="w-full h-11 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
          >
            {isVerifying ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Verify code
              </>
            )}
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={onResend}
              disabled={resendCooldown > 0}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-600 hover:text-amber-700 disabled:text-muted-foreground disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${resendCooldown > 0 ? "" : ""}`}
              />
              {resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : "Resend code"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
