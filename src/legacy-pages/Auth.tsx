"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import {
  Loader2,
  Mail,
  Lock,
  User,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  Heart,
  Star,
  Check,
  X,
  Eye,
  EyeOff,
  RefreshCw,
  KeyRound,
  Phone,
  Shield,
} from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { otpSchema } from "@/shared/lib/validation/schemas";
import { Login2FAView } from "@/features/auth/components/Login2FAView";
import { useAuthFlow } from "@/features/auth/hooks/useAuthFlow";
import { trackLogin } from "@/shared/lib/analytics";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import {
  isOAuthCallbackUrl,
  sanitizeRedirectPath,
} from "@/features/auth/lib/authSecurity";
import { useAuth } from "@/app/providers/AuthContext";
import { invokeEdgeFunction } from "@/shared/lib/invokeEdgeFunction";
import { logger } from "@/shared/lib/logger";
import { usePhoneOtp } from "@/features/auth/hooks/usePhoneOtp";
import { PhoneOtpModal } from "@/features/auth/components/PhoneOtpModal";
import { signUpSchema } from "@/shared/lib/validation/schemas";
import { useCarrierDetect } from "@/features/auth/hooks/useCarrierDetect";
import { CarrierBadge } from "@/features/auth/components/CarrierBadge";

// Password strength indicator
const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  const requirements = [
    { label: "8+ characters", met: password.length >= 8 },
    { label: "Lowercase letter", met: /[a-z]/.test(password) },
    { label: "Uppercase letter", met: /[A-Z]/.test(password) },
    { label: "Number", met: /\d/.test(password) },
    {
      label: "Special character",
      met: /[@$!%*?&#^()_+=\-[\]{}|;:,.<>]/.test(password),
    },
  ];

  const strength = requirements.filter((r) => r.met).length;
  const strengthLabel =
    strength <= 2 ? "Weak" : strength <= 4 ? "Good" : "Strong";
  const strengthColor =
    strength <= 2
      ? "bg-red-500"
      : strength <= 4
        ? "bg-amber-500"
        : "bg-green-500";

  return (
    <div className="space-y-2 mt-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i <= strength ? strengthColor : "bg-muted"
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span
          className={`text-[10px] font-bold uppercase tracking-wider ${
            strength <= 2
              ? "text-red-500"
              : strength <= 4
                ? "text-amber-500"
                : "text-green-500"
          }`}
        >
          {strengthLabel}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-2 gap-y-1">
        {requirements.map((req, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[10px]">
            {req.met ? (
              <Check className="h-3 w-3 text-green-500" />
            ) : (
              <X className="h-3 w-3 text-muted-foreground" />
            )}
            <span
              className={
                req.met ? "text-green-600 font-medium" : "text-muted-foreground"
              }
            >
              {req.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// OTP Email Verification Component
const OTPVerificationView = ({
  email,
  password,
  onResend,
  onBackToSignUp,
  onVerified,
  resending,
  onGateRefresh,
}: {
  email: string;
  password?: string;
  onResend: () => void;
  onBackToSignUp: () => void;
  onVerified: () => void;
  resending: boolean;
  onGateRefresh: () => Promise<void>;
}) => {
  const [countdown, setCountdown] = useState(60);
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const verifyingRef = useRef(false);
  const router = useRouter();
  const navigate = useCallback(
    (path: string, opts?: { replace?: boolean }) =>
      opts?.replace ? router.replace(path) : router.push(path),
    [router],
  );

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleResend = () => {
    if (countdown === 0) {
      onResend();
      setCountdown(60);
      setOtp("");
      setVerifyError(null);
    }
  };

  const handleOtpChange = useCallback((value: string) => {
    setOtp(value.replace(/\D/g, ""));
    setVerifyError(null);
  }, []);

  const handleVerify = useCallback(async () => {
    if (verifyingRef.current) return;

    const validation = otpSchema.safeParse({ code: otp });
    if (!validation.success) {
      const first = validation.error.issues[0];
      setVerifyError(
        otp.length === 0
          ? "Please enter the 6-digit verification code."
          : (first?.message ??
              "Verification code must contain exactly 6 digits."),
      );
      return;
    }

    verifyingRef.current = true;
    setVerifying(true);
    setVerifyError(null);

    try {
      const { data: verifyData, error: invokeError } =
        await supabase.functions.invoke("verify-email-code", {
          body: { email, code: validation.data.code },
        });

      if (invokeError || !verifyData?.valid) {
        const errCode = (verifyData?.code as string | undefined) ?? "";
        const rawMsg = (verifyData?.error as string | undefined) ?? "";
        const lower = rawMsg.toLowerCase();

        let message: string;
        if (
          errCode === "err_rate_limit" ||
          lower.includes("rate") ||
          lower.includes("attempts")
        ) {
          message = "Too many attempts. Please wait before trying again.";
        } else if (errCode === "err_no_code" || lower.includes("expired")) {
          message = "This verification code has expired. Request a new code.";
        } else if (
          errCode === "err_otp_mismatch" ||
          lower.includes("invalid") ||
          lower.includes("incorrect")
        ) {
          message = "Incorrect verification code. Please try again.";
        } else if (
          invokeError?.message?.toLowerCase().includes("network") ||
          lower.includes("connection")
        ) {
          message =
            "Unable to verify code. Check your connection and try again.";
        } else if (errCode === "err_env" || errCode === "err_unhandled") {
          message = "Something went wrong. Please try again later.";
        } else {
          message = "Invalid or expired verification code. Please try again.";
        }

        setVerifyError(message);
        setOtp("");
        setTimeout(() => {
          const firstInput = document.querySelector(
            'input[data-input-otp="true"], input[data-input-otp]',
          ) as HTMLInputElement | null;
          firstInput?.focus();
        }, 50);
        return;
      }

      toast.success("Account verified successfully!");

      if (password) {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        let user = currentSession?.user;

        if (!user) {
          const { data: signInData, error: signInError } =
            await supabase.auth.signInWithPassword({ email, password });

          if (signInError) {
            logger.warn("Auto sign-in failed after verification", signInError);
            toast.info("Email verified! Please sign in to continue.");
            onVerified();
            navigate("/auth", { replace: true });
            return;
          }
          user = signInData?.user;
        }

        if (user) {
          await supabase
            .from("profiles")
            .update({ last_email_verified_at: new Date().toISOString() })
            .eq("id", user.id);
          await onGateRefresh();
        }

        onVerified();
        navigate("/complete-profile", { replace: true });
        return;
      }

      const {
        data: { session: existingSession },
      } = await supabase.auth.getSession();

      if (existingSession?.user) {
        await supabase
          .from("profiles")
          .update({ last_email_verified_at: new Date().toISOString() })
          .eq("id", existingSession.user.id);
      }

      onVerified();
      sessionStorage.removeItem("luxees:pending-verify-email");
      await onGateRefresh();

      if (existingSession) {
        navigate("/", { replace: true });
      } else {
        toast.info("Email verified! Please sign in to continue.");
        navigate("/auth", { replace: true });
      }
    } catch (error: unknown) {
      logger.warn("Verification error", error);
      setVerifyError(
        "Unable to verify code. Check your connection and try again.",
      );
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  }, [otp, email, password, onVerified, onGateRefresh, navigate]);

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
          Verify Your Email
        </h2>
        <p className="text-muted-foreground">We've sent a 6-digit code to</p>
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
            onComplete={handleVerify}
            aria-label="Enter your 6-digit email verification code"
          >
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot
                  key={i}
                  index={i}
                  className={`w-12 h-14 text-xl border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 ${verifyError ? "border-destructive" : ""}`}
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          {verifyError && (
            <p
              role="alert"
              aria-live="polite"
              className="text-sm font-medium text-destructive"
            >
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
              Verify & Create Account
              <ArrowRight className="ml-2 h-5 w-5" />
            </>
          )}
        </Button>

        <p className="text-sm text-muted-foreground">
          Code expires in 10 minutes
        </p>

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
            {countdown > 0 ? `Resend in ${countdown}s` : "Resend Code"}
          </Button>

          <Button
            variant="ghost"
            onClick={onBackToSignUp}
            className="text-muted-foreground hover:text-foreground hover:bg-accent"
          >
            Back to Sign Up
          </Button>
        </div>
      </div>
    </motion.div>
  );
};

export default function Auth() {
  const router = useRouter();
  const navigate = useCallback(
    (path: string, opts?: { replace?: boolean }) =>
      opts?.replace ? router.replace(path) : router.push(path),
    [router],
  );
  const searchParams = useSearchParams();
  const {
    isAuthenticated,
    isLoading: authLoading,
    session,
    signOut,
    isAdmin,
  } = useAuth();
  const { gateStatus, isGateLoading, refreshGate } = useAuth();
  const hasHandledOAuthCallback = useRef(false);
  const isOAuthReturn = isOAuthCallbackUrl();
  const urlStep = searchParams?.get("step");
  // show2FA must ONLY be true when gate is two_factor (or loading during initial page load
  // with ?step=2fa in URL). After refreshGate() clears the gate to "none"/"complete",
  // the URL param alone must NOT keep the 2FA view active, or we get a flicker + re-init loop.
  const show2FA =
    gateStatus === "two_factor" ||
    (urlStep === "2fa" && gateStatus === "loading");
  const showVerify =
    (gateStatus === "email_verify" && !!session) ||
    (urlStep === "verify" && gateStatus === "loading");
  const safeRedirectPath =
    sanitizeRedirectPath(searchParams?.get("redirect")) || "/";
  const [isSignUp, setIsSignUp] = useState(
    searchParams?.get("tab") === "signup",
  );
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Input states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());

  const { carrier, isChecking } = useCarrierDetect(phone);

  const {
    step,
    loading,
    errors,
    setErrors,
    handleSignIn,
    handleGoogleSignIn,
    handleOAuthCallback,
    completePostAuthRedirect,
    handleSignUp,
    handleResendVerification,
    hydrateVerifyStepFromStorage,
    initTwoFactorStep,
    verificationEmail,
    verificationFullName,
    resetVerificationStates,
    login2FAEmail,
    login2FAUserId,
  } = useAuthFlow(safeRedirectPath);

  const validateSignUpField = useCallback(
    (field: string, value?: string, allValues?: Record<string, string>) => {
      const fieldValue = value ?? "";
      const values = allValues ?? {
        email,
        password,
        confirmPassword,
        fullName,
        phone,
      };

      if (field === "confirmPassword") {
        if (fieldValue !== values.password) {
          return "Passwords do not match.";
        }
        return "";
      }

      if (field === "password") {
        if (!fieldValue) return "";
        if (fieldValue.length < 8)
          return "Password must be at least 8 characters";
        if (!/[a-z]/.test(fieldValue))
          return "Include at least one lowercase letter";
        if (!/[A-Z]/.test(fieldValue))
          return "Include at least one uppercase letter";
        if (!/\d/.test(fieldValue)) return "Include at least one number";
        if (!/[^A-Za-z0-9\s]/.test(fieldValue))
          return "Include at least one special character (e.g. @ # ! _)";
        return "";
      }

      // Name, email and phone: show the same message the submit check uses,
      // so a disabled "Create account" button always has a visible reason.
      const result = signUpSchema.safeParse({ ...values, [field]: fieldValue });
      if (!result.success) {
        const issue = result.error.issues.find((i) => i.path[0] === field);
        if (issue) return issue.message;
      }
      return "";
    },
    [email, password, confirmPassword, fullName, phone],
  );

  const handleBlur = useCallback(
    (field: string) => {
      setTouchedFields((prev) => new Set(prev).add(field));
      const values: Record<string, string> = {
        email,
        password,
        confirmPassword,
        fullName,
        phone,
      };
      const error = validateSignUpField(field, values[field] ?? "", values);
      setFieldErrors((prev) => ({ ...prev, [field]: error }));
    },
    [validateSignUpField, email, password, confirmPassword, fullName, phone],
  );

  const handleFieldChange = useCallback(
    (field: string, value: string, setter: (v: string) => void) => {
      setter(value);
      if (touchedFields.has(field)) {
        const currentValues = {
          email: field === "email" ? value : email,
          password: field === "password" ? value : password,
          confirmPassword:
            field === "confirmPassword" ? value : confirmPassword,
          fullName: field === "fullName" ? value : fullName,
          phone: field === "phone" ? value : phone,
        };
        const error = validateSignUpField(field, value, currentValues);
        setFieldErrors((prev) => ({ ...prev, [field]: error }));
      }
      if (
        field === "password" &&
        touchedFields.has("confirmPassword") &&
        confirmPassword
      ) {
        const confirmError =
          confirmPassword !== (field === "password" ? value : password)
            ? "Passwords do not match."
            : "";
        setFieldErrors((prev) => ({
          ...prev,
          confirmPassword: confirmError,
        }));
      }
    },
    [
      touchedFields,
      email,
      password,
      confirmPassword,
      fullName,
      phone,
      validateSignUpField,
    ],
  );

  const isSignUpFormValid = useMemo(() => {
    if (!isSignUp) return true;
    const result = signUpSchema.safeParse({
      email,
      password,
      confirmPassword,
      fullName,
      phone,
    });
    return result.success;
  }, [isSignUp, email, password, confirmPassword, fullName, phone]);

  // SMS not configured on the server: sign up with an unverified phone;
  // the email code still verifies the account.
  const handlePhoneUnavailable = useCallback(
    (normalizedPhone: string) => {
      handleSignUp({
        email,
        password,
        confirmPassword,
        fullName,
        phone: normalizedPhone,
      });
    },
    [email, password, confirmPassword, fullName, handleSignUp],
  );

  const handlePhoneVerified = useCallback(
    (verifiedPhone: string) => {
      handleSignUp(
        { email, password, confirmPassword, fullName, phone: verifiedPhone },
        { phoneVerified: true },
      );
    },
    [email, password, confirmPassword, fullName, handleSignUp],
  );

  const {
    isSending: isPhoneSending,
    isVerifying: isPhoneVerifying,
    isModalOpen: isPhoneModalOpen,
    resendCooldown: phoneResendCooldown,
    sendOtp,
    verifyOtp,
    closeModal: closePhoneModal,
    error: phoneError,
  } = usePhoneOtp({
    context: "signup",
    onVerified: handlePhoneVerified,
    onUnavailable: handlePhoneUnavailable,
  });

  const { settings } = useStoreSettings();

  // Removed problematic cleanup effect that was logging users out after successful verification

  useEffect(() => {
    document.title = isSignUp
      ? `Create Account | ${settings.store_name}`
      : `Sign In | ${settings.store_name}`;
  }, [isSignUp, settings.store_name]);

  useEffect(() => {
    if (showVerify) {
      hydrateVerifyStepFromStorage();
    }
    if (show2FA && session?.user) {
      initTwoFactorStep(session.user.id, session.user.email ?? login2FAEmail);
      if (urlStep !== "2fa") {
        navigate("/auth?step=2fa", { replace: true });
      }
    }
  }, [
    showVerify,
    show2FA,
    urlStep,
    session,
    hydrateVerifyStepFromStorage,
    initTwoFactorStep,
    login2FAEmail,
    navigate,
  ]);

  useEffect(() => {
    if (!show2FA || !session?.user) return;
    if (!session.user.email) {
      logger.warn("Cannot send 2FA code: user email not available in session");
      return;
    }

    const sentKey = `luxees:2fa-sent:${session.user.id}:${session.user.last_sign_in_at ?? "unknown"}`;
    if (sessionStorage.getItem(sentKey) === "1") return;

    sessionStorage.setItem(sentKey, "1");

    invokeEdgeFunction("send-2fa-code", {
      body: {
        userId: session.user.id,
        email: session.user.email,
        type: "login",
      },
      session,
    })
      .then(({ data, errorMessage }) => {
        if (errorMessage || !data?.success) {
          logger.warn("send-2fa-code failed", { errorMessage, data });
          sessionStorage.removeItem(sentKey);
          toast.error(
            "Could not send your verification code. Please use the resend button below.",
          );
        }
      })
      .catch((err) => {
        logger.warn("send-2fa-code invocation threw", err);
        sessionStorage.removeItem(sentKey);
        toast.error(
          "Could not send your verification code. Please try the resend button.",
        );
      });
  }, [show2FA, session]);

  useEffect(() => {
    if (!isOAuthReturn || hasHandledOAuthCallback.current) return;
    if (authLoading) return;

    (async () => {
      try {
        await handleOAuthCallback(session ?? undefined);
        hasHandledOAuthCallback.current = true;
      } catch {
        hasHandledOAuthCallback.current = false;
      }
    })();
  }, [isOAuthReturn, authLoading, session, handleOAuthCallback]);

  useEffect(() => {
    if (isGateLoading || authLoading || isOAuthReturn) return;
    if (!isAuthenticated || gateStatus !== "none") return;
    if (showVerify || show2FA) return;
    navigate(
      isAdmin && safeRedirectPath === "/" ? "/admin" : safeRedirectPath,
      { replace: true },
    );
  }, [
    isGateLoading,
    authLoading,
    isOAuthReturn,
    isAuthenticated,
    isAdmin,
    gateStatus,
    showVerify,
    show2FA,
    navigate,
    safeRedirectPath,
  ]);

  const onSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSignIn(email, password);
  };

  const onSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const allTouched = new Set<string>([
      ...touchedFields,
      "email",
      "password",
      "confirmPassword",
      "fullName",
      "phone",
    ]);
    setTouchedFields(allTouched);

    const validation = signUpSchema.safeParse({
      email,
      password,
      confirmPassword,
      fullName,
      phone,
    });
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      setFieldErrors(fieldErrors);
      return;
    }

    sendOtp(validation.data.phone);
  };

  if (loading && !showVerify && !show2FA) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground font-medium">Authenticating...</p>
        </motion.div>
      </div>
    );
  }

  // Gate error state — blocking UI with sign-out option
  const isGateError =
    searchParams?.get("error") === "gate_failure" || gateStatus === "error";

  if (isGateError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md mx-auto px-4 text-center space-y-6">
          <div className="p-4 bg-destructive/10 rounded-full inline-flex mx-auto">
            <Shield className="h-12 w-12 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold">
            Something went wrong with your account
          </h1>
          <p className="text-muted-foreground">
            Please contact support to resolve this issue. You can sign out and
            try again.
          </p>
          <Button
            variant="outline"
            onClick={async () => {
              await signOut();
              window.location.reload();
            }}
          >
            Sign Out
          </Button>
        </div>
      </div>
    );
  }

  // Hide navigation during verification/2FA to prevent bypass
  const showNavigation = !showVerify && !show2FA;

  return (
    <>
      {showNavigation && <Navigation />}

      <main className="min-h-screen bg-background relative overflow-hidden">
        {/* Floating Decorative Orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute top-20 left-10 w-72 h-72 bg-primary/8 rounded-full blur-3xl"
            animate={{
              y: [0, -20, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute bottom-32 right-16 w-96 h-96 bg-secondary/40 rounded-full blur-3xl"
            animate={{
              y: [0, 20, 0],
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1,
            }}
          />
        </div>

        <div className="relative z-10 py-16 px-4 min-h-[calc(100vh-80px)] flex items-center justify-center">
          <div className="w-full max-w-5xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
              {/* Left side - Branding */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="hidden lg:block space-y-8"
              >
                <div className="space-y-4">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-secondary/60 backdrop-blur-md rounded-full border border-border shadow-sm"
                  >
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium text-foreground/80">
                      Premium Fashion Experience
                    </span>
                  </motion.div>

                  <h1 className="text-5xl font-display font-bold leading-tight">
                    <span className="text-gradient">Your Style,</span>
                    <br />
                    <span className="text-foreground">Your Story</span>
                  </h1>

                  <p className="text-lg text-muted-foreground max-w-md">
                    Join thousands of fashion enthusiasts who trust{" "}
                    {settings.store_name} for their wardrobe essentials.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    {
                      icon: ShoppingBag,
                      label: "Exclusive Collections",
                      value: "500+",
                    },
                    { icon: Heart, label: "Happy Customers", value: "10K+" },
                    { icon: Star, label: "5-Star Reviews", value: "2K+" },
                  ].map((stat, i) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + i * 0.1 }}
                      className="text-center p-4 bg-card/60 backdrop-blur-md rounded-2xl border border-border shadow-sm hover:shadow-md hover:border-primary/20 transition-all"
                    >
                      <stat.icon className="h-6 w-6 mx-auto mb-2 text-primary" />
                      <p className="text-2xl font-bold text-foreground">
                        {stat.value}
                      </p>
                      <p className="text-xs text-muted-foreground font-medium">
                        {stat.label}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Right side - Auth form */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="w-full max-w-md mx-auto lg:mx-0"
              >
                <div className="bg-card/90 backdrop-blur-2xl rounded-3xl p-8 shadow-2xl border border-border">
                  {show2FA ? (
                    <Login2FAView
                      email={login2FAEmail}
                      userId={login2FAUserId}
                      onVerified={() => {
                        const provider =
                          session?.user.app_metadata?.provider ?? "email";
                        trackLogin(provider === "google" ? "google" : "email");
                        completePostAuthRedirect();
                      }}
                      onCancel={async () => {
                        await supabase.auth.signOut();
                        window.location.reload();
                      }}
                    />
                  ) : showVerify ? (
                    <OTPVerificationView
                      email={
                        verificationEmail ||
                        (typeof window !== "undefined"
                          ? sessionStorage.getItem(
                              "luxees:pending-verify-email",
                            )
                          : null) ||
                        ""
                      }
                      password={password}
                      onResend={handleResendVerification}
                      onBackToSignUp={resetVerificationStates}
                      onVerified={() => {
                        resetVerificationStates();
                        setPassword("");
                      }}
                      resending={loading}
                      onGateRefresh={refreshGate}
                    />
                  ) : (
                    <>
                      {/* Logo Area */}
                      <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/15 rounded-2xl mb-4 shadow-sm">
                          <ShoppingBag className="h-8 w-8 text-primary" />
                        </div>
                        <h2 className="text-2xl font-display font-bold text-foreground">
                          {isSignUp ? "Create Account" : "Welcome Back"}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">
                          {isSignUp
                            ? "Start your fashion journey today"
                            : "Sign in to continue shopping"}
                        </p>
                      </div>

                      {/* Toggle */}
                      <div className="flex p-1 bg-muted rounded-xl mb-6 border border-border">
                        <button
                          onClick={() => setIsSignUp(false)}
                          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${
                            !isSignUp
                              ? "bg-card text-primary shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          Sign In
                        </button>
                        <button
                          onClick={() => setIsSignUp(true)}
                          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all ${
                            isSignUp
                              ? "bg-card text-primary shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          Sign Up
                        </button>
                      </div>

                      {/* Unified Form */}
                      <AnimatePresence mode="wait">
                        <motion.form
                          key={isSignUp ? "signup" : "signin"}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.2 }}
                          onSubmit={isSignUp ? onSignUpSubmit : onSignInSubmit}
                          className="space-y-5"
                        >
                          {isSignUp && (
                            <div className="space-y-2">
                              <Label
                                htmlFor="fullName"
                                className="text-sm font-semibold text-foreground pl-1"
                              >
                                Full Name
                              </Label>
                              <div className="relative group">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input
                                  id="fullName"
                                  type="text"
                                  placeholder="John Doe"
                                  value={fullName}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      "fullName",
                                      e.target.value,
                                      setFullName,
                                    )
                                  }
                                  onBlur={() =>
                                    isSignUp && handleBlur("fullName")
                                  }
                                  className={`pl-11 h-12 bg-background/50 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${fieldErrors.fullName || errors.fullName ? "border-destructive ring-2 ring-destructive/10" : ""}`}
                                  required
                                />
                              </div>
                              {(fieldErrors.fullName || errors.fullName) && (
                                <p className="text-xs font-medium text-red-500 pl-1">
                                  {fieldErrors.fullName || errors.fullName}
                                </p>
                              )}
                            </div>
                          )}
                          {isSignUp && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 pl-1">
                                <Label
                                  htmlFor="phone"
                                  className="text-sm font-semibold text-foreground"
                                >
                                  Phone Number
                                </Label>
                                <CarrierBadge
                                  carrier={carrier}
                                  isChecking={isChecking}
                                />
                              </div>
                              <div className="relative group">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input
                                  id="phone"
                                  type="tel"
                                  placeholder="0312 3456789"
                                  value={phone}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      "phone",
                                      e.target.value,
                                      setPhone,
                                    )
                                  }
                                  onBlur={() => isSignUp && handleBlur("phone")}
                                  className={`pl-11 h-12 bg-background/50 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${fieldErrors.phone || errors.phone ? "border-destructive ring-2 ring-destructive/10" : ""}`}
                                  required
                                />
                              </div>
                              {(fieldErrors.phone || errors.phone) && (
                                <p className="text-xs font-medium text-red-500 pl-1">
                                  {fieldErrors.phone || errors.phone}
                                </p>
                              )}
                            </div>
                          )}

                          <div className="space-y-2">
                            <Label
                              htmlFor="email"
                              className="text-sm font-semibold text-foreground pl-1"
                            >
                              Email Address
                            </Label>
                            <div className="relative group">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) =>
                                  handleFieldChange(
                                    "email",
                                    e.target.value,
                                    setEmail,
                                  )
                                }
                                onBlur={() => isSignUp && handleBlur("email")}
                                className={`pl-11 h-12 bg-background/50 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${fieldErrors.email || errors.email ? "border-destructive ring-2 ring-destructive/10" : ""}`}
                                required
                              />
                            </div>
                            {(fieldErrors.email || errors.email) && (
                              <p className="text-xs font-medium text-red-500 pl-1">
                                {fieldErrors.email || errors.email}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between pl-1">
                              <Label
                                htmlFor="password"
                                title="Password"
                                className="text-sm font-semibold text-foreground"
                              >
                                Password
                              </Label>
                              {!isSignUp && (
                                <Link
                                  href="/forgot-password"
                                  className="text-xs font-semibold text-primary hover:text-primary/80"
                                >
                                  Forgot password?
                                </Link>
                              )}
                            </div>
                            <div className="relative group">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                              <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={`pl-11 pr-11 h-12 bg-background/50 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${errors.password ? "border-destructive ring-2 ring-destructive/10" : ""}`}
                                required
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-5 w-5" />
                                ) : (
                                  <Eye className="h-5 w-5" />
                                )}
                              </button>
                            </div>
                            {errors.password && (
                              <p className="text-xs font-medium text-red-500 pl-1">
                                {errors.password}
                              </p>
                            )}
                            {isSignUp && password.length > 0 && (
                              <PasswordStrengthIndicator password={password} />
                            )}
                          </div>

                          {isSignUp && (
                            <div className="space-y-2">
                              <Label
                                htmlFor="confirmPassword"
                                className="text-sm font-semibold text-foreground pl-1"
                              >
                                Confirm Password
                              </Label>
                              <div className="relative group">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                <Input
                                  id="confirmPassword"
                                  type={
                                    showConfirmPassword ? "text" : "password"
                                  }
                                  placeholder="••••••••"
                                  value={confirmPassword}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      "confirmPassword",
                                      e.target.value,
                                      setConfirmPassword,
                                    )
                                  }
                                  onBlur={() => handleBlur("confirmPassword")}
                                  className={`pl-11 pr-11 h-12 bg-background/50 border-border rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${fieldErrors.confirmPassword ? "border-destructive ring-2 ring-destructive/10" : ""}`}
                                  required
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                  }
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                  ) : (
                                    <Eye className="h-5 w-5" />
                                  )}
                                </button>
                              </div>
                              {fieldErrors.confirmPassword && (
                                <p className="text-xs font-medium text-red-500 pl-1">
                                  {fieldErrors.confirmPassword}
                                </p>
                              )}
                            </div>
                          )}

                          <Button
                            type="submit"
                            disabled={
                              loading ||
                              isPhoneSending ||
                              (isSignUp && !isSignUpFormValid)
                            }
                            className="w-full h-12 gradient-primary text-primary-foreground font-semibold rounded-xl shadow-sm shadow-primary/20 transition-all duration-200 active:scale-[0.98] mt-2 border-0"
                          >
                            {loading || isPhoneSending ? (
                              <div className="flex items-center justify-center">
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                {isPhoneSending
                                  ? "Sending Code..."
                                  : isSignUp
                                    ? "Creating Account..."
                                    : "Signing In..."}
                              </div>
                            ) : (
                              <div className="flex items-center justify-center">
                                {isSignUp
                                  ? "Create My Account"
                                  : "Sign In to My Account"}
                                <ArrowRight className="ml-2 h-5 w-5" />
                              </div>
                            )}
                          </Button>
                        </motion.form>
                      </AnimatePresence>

                      <div className="mt-8 pt-6 border-t border-border text-center">
                        <p className="text-sm text-muted-foreground mb-4">
                          Or continue with
                        </p>
                        <div className="flex gap-4">
                          <Button
                            variant="outline"
                            className="flex-1 h-12 rounded-xl border-border hover:bg-secondary font-semibold text-foreground"
                            onClick={handleGoogleSignIn}
                            disabled={loading}
                          >
                            <svg
                              width="20"
                              height="20"
                              viewBox="-3 0 262 262"
                              xmlns="http://www.w3.org/2000/svg"
                              preserveAspectRatio="xMidYMid"
                              className="mr-2"
                            >
                              <path
                                d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622 38.755 30.023 2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
                                fill="#4285F4"
                              />
                              <path
                                d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055-34.523 0-63.824-22.773-74.269-54.25l-1.531.13-40.298 31.187-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
                                fill="#34A853"
                              />
                              <path
                                d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82 0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602l42.356-32.782"
                                fill="#FBBC05"
                              />
                              <path
                                d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0 79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
                                fill="#EB4335"
                              />
                            </svg>
                            {loading ? "Please wait..." : "Google"}
                          </Button>
                        </div>

                        <p className="text-center text-xs text-muted-foreground mt-6">
                          By continuing, you agree to our{" "}
                          <a
                            href="/terms"
                            className="text-primary hover:underline font-medium"
                          >
                            Terms
                          </a>{" "}
                          and{" "}
                          <a
                            href="/privacy"
                            className="text-primary hover:underline font-medium"
                          >
                            Privacy Policy
                          </a>
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <PhoneOtpModal
                  open={isPhoneModalOpen}
                  phone={phone}
                  isVerifying={isPhoneVerifying}
                  resendCooldown={phoneResendCooldown}
                  error={phoneError}
                  onVerify={verifyOtp}
                  onResend={() => sendOtp(phone)}
                  onClose={closePhoneModal}
                />
              </motion.div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
