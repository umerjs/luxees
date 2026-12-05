"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { signInSchema, signUpSchema } from "@/shared/lib/validation/schemas";
import { trackLogin, trackSignUp } from "@/shared/lib/analytics";
import { logger } from "@/shared/lib/logger";
import {
  getDeviceScopedIdentifier,
  PENDING_OAUTH_REDIRECT_KEY,
  sanitizeRedirectPath,
  waitForOAuthSession,
} from "@/features/auth/lib/authSecurity";

const PENDING_VERIFY_EMAIL_KEY = "luxees:pending-verify-email";

function readOAuthErrorFromHash(): string | null {
  const queryParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hash);

  const errorCode =
    queryParams.get("error") ||
    queryParams.get("error_code") ||
    hashParams.get("error") ||
    hashParams.get("error_code");
  const errorDescription =
    queryParams.get("error_description") || hashParams.get("error_description");

  if (!errorCode && !errorDescription) return null;
  return errorDescription ?? "OAuth authentication failed.";
}

function clearTransientOAuthParams(): void {
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.delete("oauth");
  currentUrl.searchParams.delete("error");
  currentUrl.searchParams.delete("error_code");
  currentUrl.searchParams.delete("error_description");
  currentUrl.searchParams.delete("code");
  currentUrl.searchParams.delete("state");
  currentUrl.searchParams.delete("redirect");
  currentUrl.hash = "";

  window.history.replaceState(
    {},
    document.title,
    `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`,
  );
}

export type AuthFlowStep =
  "signin" | "signup" | "verify" | "2fa" | "oauth_loading" | "forgot_password";

export const useAuthFlow = (redirectTo?: string) => {
  const router = useRouter();
  const navigate = useCallback(
    (path: string, opts?: { replace?: boolean }) =>
      opts?.replace ? router.replace(path) : router.push(path),
    [router],
  );
  const safeRedirectPath = sanitizeRedirectPath(redirectTo) || "/";
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [step, setStep] = useState<AuthFlowStep>("signin");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationFullName, setVerificationFullName] = useState("");
  const [login2FAEmail, setLogin2FAEmail] = useState("");
  const [login2FAUserId, setLogin2FAUserId] = useState("");

  const resetVerificationStates = () => {
    setStep("signin");
    setVerificationEmail("");
    setVerificationFullName("");
    sessionStorage.removeItem(PENDING_VERIFY_EMAIL_KEY);
  };

  const reset2FAStates = () => {
    setStep("signin");
    setLogin2FAEmail("");
    setLogin2FAUserId("");
  };

  const recordLoginAttempt = async (
    identifier: string,
    wasSuccessful: boolean,
  ) => {
    try {
      const { error } = await supabase.rpc("record_auth_login_attempt", {
        p_identifier: identifier,
        p_identifier_type: "email",
        p_was_successful: wasSuccessful,
      });
      if (error) {
        logger.warn("Failed to record login attempt", error);
      }
    } catch (err) {
      logger.warn("Login attempt recording error", err);
    }
  };

  const checkLockout = useCallback(async (email: string): Promise<boolean> => {
    try {
      const { data: isLocked, error } = await supabase.rpc(
        "check_account_lockout",
        {
          p_identifier: email,
          p_type: "email",
        },
      );
      if (error) {
        logger.error("Lockout RPC error — failing open", error);
        return false;
      }
      return isLocked === true;
    } catch (err) {
      logger.error("Lockout RPC exception — failing open", err);
      return false;
    }
  }, []);

  const handleSignIn = async (emailInput: string, passwordInput: string) => {
    setErrors({});
    const validation = signInSchema.safeParse({
      email: emailInput,
      password: passwordInput,
    });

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
      const normalizedEmail = validation.data.email.trim().toLowerCase();

      if (await checkLockout(normalizedEmail)) {
        toast.error(
          "Your account is temporarily locked. Please try again later.",
        );
        return;
      }

      const { data: signInData, error } =
        await supabase.auth.signInWithPassword({
          email: validation.data.email,
          password: validation.data.password,
        });

      if (error) {
        if (error.message.includes("Email not confirmed")) {
          setVerificationEmail(validation.data.email);
          setStep("verify");
          toast.info("Please verify your email to sign in.");
        } else if (error.message.includes("Invalid login credentials")) {
          await recordLoginAttempt(normalizedEmail, false);
          toast.error("Incorrect email or password.");
        } else {
          toast.error(error.message);
        }
        return;
      }

      await recordLoginAttempt(normalizedEmail, true);

      if (!signInData?.user) {
        toast.error("An unexpected error occurred. Please try again.");
        return;
      }

      toast.success("Welcome back!");
      trackLogin("email");

      // Admins land in the console (which forwards to store onboarding on a
      // fresh store) unless they were sent here from a specific page.
      let destination = safeRedirectPath;
      if (destination === "/") {
        const { data: adminRole } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", signInData.user.id)
          .eq("role", "admin")
          .eq("active", true)
          .maybeSingle();
        if (adminRole) destination = "/admin";
      }
      navigate(destination, { replace: true });
    } catch {
      toast.error("Connection error. Check your internet and retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrors({});

    try {
      const deviceIdentifier = getDeviceScopedIdentifier("google-oauth");
      const { data: rateData, error: rateError } = await supabase.rpc(
        "check_login_rate_limit",
        {
          p_identifier: `google-oauth:${deviceIdentifier}`,
          p_max_attempts: 8,
          p_lockout_minutes: 15,
        },
      );

      if (rateError) {
        toast.error("Security check failed. Please try again.");
        return;
      }

      const rateStatus = rateData?.[0];
      if (rateStatus?.is_blocked) {
        toast.error(
          "Too many Google sign-in attempts. Please wait and try again.",
        );
        return;
      }

      localStorage.setItem(PENDING_OAUTH_REDIRECT_KEY, safeRedirectPath);
      setStep("oauth_loading");

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        setStep("signin");
        toast.error(error.message || "Google sign-in failed.");
      }
    } catch (error) {
      logger.warn("Google sign-in initialization failed", error);
      setStep("signin");
      toast.error("Unable to start Google sign-in.");
    } finally {
      setLoading(false);
    }
  };

  const getStoredOAuthRedirect = useCallback(() => {
    const redirect = localStorage.getItem(PENDING_OAUTH_REDIRECT_KEY);
    if (redirect) {
      localStorage.removeItem(PENDING_OAUTH_REDIRECT_KEY);
    }
    return redirect;
  }, []);

  const completePostAuthRedirect = useCallback(() => {
    const stored = getStoredOAuthRedirect();
    const redirectToUse = sanitizeRedirectPath(stored) ?? safeRedirectPath;
    navigate(redirectToUse, { replace: true });
  }, [getStoredOAuthRedirect, navigate, safeRedirectPath]);

  const handleOAuthCallback = useCallback(
    async (knownSession?: Session | null) => {
      setStep("oauth_loading");
      setLoading(true);
      try {
        const oauthErrorMessage = readOAuthErrorFromHash();
        if (oauthErrorMessage) {
          clearTransientOAuthParams();
          toast.error(oauthErrorMessage);
          setStep("signin");
          return;
        }

        const session = knownSession?.user
          ? knownSession
          : await waitForOAuthSession();

        if (!session?.user) {
          clearTransientOAuthParams();
          toast.error("Google sign-in failed. Please try again.");
          setStep("signin");
          return;
        }

        clearTransientOAuthParams();
        toast.success("Signed in with Google.");
        trackLogin("google");

        const email = session.user.email;
        if (email) {
          await recordLoginAttempt(email, true);
        }

        completePostAuthRedirect();
      } catch (error) {
        logger.error("OAuth callback verification failed", error);
        clearTransientOAuthParams();
        toast.error("Unable to complete Google sign-in.");
        await supabase.auth.signOut();
        setStep("signin");
      } finally {
        setLoading(false);
      }
    },
    [completePostAuthRedirect],
  );

  const handleSignUp = async (
    data: {
      email: string;
      password: string;
      confirmPassword: string;
      fullName: string;
      phone: string;
    },
    options?: { phoneVerified?: boolean },
  ) => {
    setErrors({});
    const validation = signUpSchema.safeParse(data);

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
      const { data: signUpData, error: signUpError } =
        await supabase.auth.signUp({
          email: validation.data.email,
          password: validation.data.password,
          options: {
            data: {
              full_name: validation.data.fullName,
              phone: validation.data.phone,
            },
          },
        });

      if (signUpError) {
        if (signUpError.message.includes("User already registered")) {
          toast.error("Account already exists. Please sign in.");
        } else {
          toast.error(signUpError.message);
        }
        return;
      }

      if (options?.phoneVerified && signUpData?.user?.id) {
        await supabase
          .from("profiles")
          .update({
            phone: validation.data.phone,
            phone_verified: true,
            phone_verified_at: new Date().toISOString(),
          } as any)
          .eq("id", signUpData.user.id);
      }

      const { data: verifyData, error: verifyError } =
        await supabase.functions.invoke("send-email-verification", {
          body: { email: validation.data.email },
        });

      if (verifyError || !verifyData?.success) {
        logger.error(
          "Failed to send verification email",
          verifyError || verifyData?.error,
        );
        toast.error(
          verifyData?.error ||
            "Failed to send verification code. Please try resending.",
        );
        return;
      }

      setVerificationEmail(validation.data.email);
      setVerificationFullName(validation.data.fullName);
      setStep("verify");
      toast.info("Please verify your email address. OTP sent.");
      trackSignUp("email");
    } catch {
      toast.error("An error occurred during sign up");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const email =
        verificationEmail ||
        sessionStorage.getItem(PENDING_VERIFY_EMAIL_KEY) ||
        "";
      if (!email) {
        toast.error("Enter your email to resend the code.");
        return;
      }

      const { data, error } = await supabase.functions.invoke(
        "send-email-verification",
        { body: { email } },
      );

      if (error) {
        logger.error("Failed to resend verification", error);
        toast.error("Failed to send code. Please try again.");
        return;
      }

      if (!data?.success) {
        logger.warn("Resend verification did not return success", data);
        toast.error(data?.error || "Failed to send code. Please try again.");
        return;
      }

      toast.success("Verification code sent!");
    } catch (err) {
      logger.error("Resend verification error", err);
      toast.error("Failed to resend code");
    }
  };

  const hydrateVerifyStepFromStorage = useCallback(() => {
    const pending = sessionStorage.getItem(PENDING_VERIFY_EMAIL_KEY);
    if (pending) {
      setVerificationEmail(pending);
      setStep("verify");
    }
  }, []);

  const initTwoFactorStep = useCallback((userId: string, email: string) => {
    setLogin2FAUserId(userId);
    setLogin2FAEmail(email);
    setStep("2fa");
  }, []);

  return {
    step,
    setStep,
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
    reset2FAStates,
    // Legacy aliases for gradual migration
    showVerification: step === "verify",
    showLogin2FA: step === "2fa",
    setShowVerification: (show: boolean) => setStep(show ? "verify" : "signin"),
    setShowLogin2FA: (show: boolean) => setStep(show ? "2fa" : "signin"),
  };
};
