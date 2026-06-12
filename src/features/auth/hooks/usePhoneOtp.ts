import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { pkPhoneSchema } from "@/shared/lib/validation/schemas";
import { toast } from "sonner";

interface UsePhoneOtpOptions {
  context: "signup" | "checkout";
  onVerified: (phone: string) => void;
}

interface UsePhoneOtpReturn {
  phone: string;
  setPhone: (phone: string) => void;
  isSending: boolean;
  isVerifying: boolean;
  isModalOpen: boolean;
  resendCooldown: number;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (code: string) => Promise<void>;
  closeModal: () => void;
  error: string | null;
}

export const usePhoneOtp = ({
  context,
  onVerified,
}: UsePhoneOtpOptions): UsePhoneOtpReturn => {
  const [phone, setPhone] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const verifyingRef = useRef(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const sendOtp = useCallback(
    async (phoneInput: string) => {
      setError(null);

      const parsed = pkPhoneSchema.safeParse(phoneInput);
      if (!parsed.success) {
        const msg = parsed.error.issues[0]?.message ?? "Invalid phone number";
        setError(msg);
        toast.error(msg);
        return;
      }

      setIsSending(true);
      try {
        const normalized = parsed.data;
        const { data: sessionData } = await supabase.auth.getSession();
        const user_id = sessionData.session?.user?.id;

        const { data, error: invokeError } = await supabase.functions.invoke(
          "send-phone-otp",
          {
            body: { phone: normalized, context, user_id: user_id ?? null },
          },
        );

        if (invokeError || !data?.success) {
          const msg =
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: unknown }).error)
              : (invokeError?.message ?? "Failed to send OTP");

          if (msg.toLowerCase().includes("rate")) {
            const rateMsg = "Too many requests. Please try again later.";
            setError(rateMsg);
            toast.error(rateMsg);
          } else {
            setError(msg);
            toast.error(msg);
          }
          return;
        }

        setPhone(normalized);
        setIsModalOpen(true);
        setResendCooldown(60);
        toast.success("Verification code sent!");
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to send verification code";
        setError(msg);
        toast.error(msg);
      } finally {
        setIsSending(false);
      }
    },
    [context],
  );

  const verifyOtp = useCallback(
    async (code: string) => {
      if (verifyingRef.current) return;
      if (code.length !== 6) {
        setError("Please enter the 6-digit code");
        return;
      }

      verifyingRef.current = true;
      setIsVerifying(true);
      setError(null);

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user_id = sessionData.session?.user?.id;

        const { data, error: invokeError } = await supabase.functions.invoke(
          "verify-phone-otp",
          {
            body: {
              phone,
              code,
              context,
              user_id: user_id ?? null,
            },
          },
        );

        if (invokeError || !data?.phone_verified) {
          const errorCode =
            data && typeof data === "object" && "code" in data
              ? String((data as { code?: unknown }).code)
              : "";
          const rawMsg =
            data && typeof data === "object" && "error" in data
              ? String((data as { error?: unknown }).error)
              : (invokeError?.message ?? "Verification failed");

          if (
            errorCode === "INVALID_OTP" ||
            rawMsg.toLowerCase().includes("invalid") ||
            rawMsg.toLowerCase().includes("expired")
          ) {
            const msg = "Incorrect code. Please try again.";
            setError(msg);
            toast.error(msg);
          } else if (rawMsg.toLowerCase().includes("rate")) {
            const msg = "Too many attempts. Please wait before trying again.";
            setError(msg);
            toast.error(msg);
          } else {
            setError(rawMsg);
            toast.error(rawMsg);
          }
          return;
        }

        setIsModalOpen(false);
        setError(null);
        toast.success("Phone verified successfully!");
        onVerified(phone);
      } catch {
        const msg =
          "Unable to verify code. Check your connection and try again.";
        setError(msg);
        toast.error(msg);
      } finally {
        verifyingRef.current = false;
        setIsVerifying(false);
      }
    },
    [phone, context, onVerified],
  );

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setError(null);
  }, []);

  return {
    phone,
    setPhone,
    isSending,
    isVerifying,
    isModalOpen,
    resendCooldown,
    sendOtp,
    verifyOtp,
    closeModal,
    error,
  };
};
