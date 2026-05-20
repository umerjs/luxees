import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { signInSchema, signUpSchema } from "@/lib/validation/schemas";
import { trackLogin, trackSignUp } from "@/lib/analytics";
import { logger } from "@/lib/logger";
import {
  getDeviceScopedIdentifier,
  PENDING_OAUTH_REDIRECT_KEY,
  sanitizeRedirectPath,
} from "@/lib/authSecurity";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";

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

/**
 * useAuthFlow hook abstracts the complexity of sign-in, sign-up,
 * email verification, and 2FA flows.
 */
export const useAuthFlow = (redirectTo?: string) => {
  const navigate = useNavigate();
  const safeRedirectPath = sanitizeRedirectPath(redirectTo) || "/";
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Verification states
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  // Security: MED-001 fix — removed verificationPassword from state as it exposes plaintext passwords
  const [verificationFullName, setVerificationFullName] = useState("");

  // 2FA states
  const [showLogin2FA, setShowLogin2FA] = useState(false);
  const [login2FAEmail, setLogin2FAEmail] = useState("");
  const [login2FAUserId, setLogin2FAUserId] = useState("");

  const resetVerificationStates = () => {
    setShowVerification(false);
    setVerificationEmail("");
    // Security: MED-001 fix — removed verificationPassword from state
    setVerificationFullName("");
  };

  const reset2FAStates = () => {
    setShowLogin2FA(false);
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
      // Check account lockout before attempting login (fail-open if RPC unavailable)
      const normalizedEmail = validation.data.email.trim().toLowerCase();
      try {
        const { data: isLocked, error: lockError } = await supabase.rpc(
          "check_account_lockout",
          {
            p_identifier: normalizedEmail,
            p_type: "email",
          },
        );

        if (lockError) {
          logger.warn("Account lockout check failed — continuing sign-in", lockError);
        } else if (isLocked) {
          toast.error(
            "Account temporarily locked due to multiple failed login attempts. Please try again later.",
          );
          setLoading(false);
          return;
        }
      } catch (rpcError) {
        logger.warn("RPC lockout check error — continuing sign-in", rpcError);
      }

      const { data: signInData, error } =
        await supabase.auth.signInWithPassword({
          email: validation.data.email,
          password: validation.data.password,
        });

      if (error) {
        if (error.message.includes("Email not confirmed")) {
          setVerificationEmail(validation.data.email);
          // Security: MED-001 fix — removed setVerificationPassword
          setShowVerification(true);
          toast.info("Please verify your email to sign in.");
        } else if (error.message.includes("Invalid login credentials")) {
          await recordLoginAttempt(normalizedEmail, false);
          toast.error("Invalid login credentials.");
        } else {
          toast.error(error.message);
        }
        setLoading(false);
        return;
      }

      await recordLoginAttempt(normalizedEmail, true);

      if (!signInData?.user) {
        toast.error("An unexpected error occurred. Please try again.");
        return;
      }

      // Check if periodic email verification is needed (30 days threshold)
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("last_email_verified_at")
        .eq("id", signInData.user.id)
        .maybeSingle();

      if (!profileError && profileData) {
        const lastVerified = profileData.last_email_verified_at;
        const needsVerification =
          !lastVerified ||
          new Date().getTime() - new Date(lastVerified).getTime() >
          30 * 24 * 60 * 60 * 1000;

        if (needsVerification) {
          const { error: verifyError } = await supabase.functions.invoke(
            "send-email-verification",
            {
              body: { email: validation.data.email },
            },
          );

          if (verifyError) {
            toast.error(
              "Security verification required but failed to send. Please try again.",
            );
            await supabase.auth.signOut();
            return;
          }

          setVerificationEmail(validation.data.email);
          // Security: MED-001 fix — removed setVerificationPassword
          setShowVerification(true);
          toast.info(
            "For security, please verify your email address to continue.",
          );
          setLoading(false);
          return;
        }
      }

      // Check 2FA status (pass JWT explicitly — session may not be on the client yet)
      try {
        const { data: statusData, errorMessage: statusError } =
          await invokeEdgeFunction("check-2fa-status", {
            body: { userId: signInData.user.id },
            session: signInData.session,
          });

        if (statusError) {
          logger.error("2FA status check failed", statusError);
          toast.error("Security check failed. Please try signing in again.");
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }

        if (!statusData?.success) {
          logger.warn("2FA status check did not return success", statusData);
          toast.error("Security check failed. Please try signing in again.");
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }

        if (statusData?.enabled) {
          const twoFaEmail = String(
            statusData.email || signInData.user.email || validation.data.email,
          );
          const { data: sendData, errorMessage: sendError } =
            await invokeEdgeFunction("send-2fa-code", {
              body: {
                userId: signInData.user.id,
                email: twoFaEmail,
                type: "login",
              },
              session: signInData.session,
            });

          if (sendError || !sendData?.success) {
            logger.error("Failed to send 2FA code", sendError || sendData);
            toast.error(
              sendError ||
                (typeof sendData?.error === "string" ? sendData.error : null) ||
                "Failed to send 2FA code. Please try again.",
            );
            await supabase.auth.signOut();
            setLoading(false);
            return;
          }

          setLogin2FAEmail(twoFaEmail);
          setLogin2FAUserId(signInData.user.id);
          setShowLogin2FA(true);
        } else {
          toast.success("Welcome back!");
          trackLogin("email");
          navigate(safeRedirectPath, { replace: true });
        }
      } catch (error: any) {
        logger.error("Error during 2FA flow", error);
        toast.error("An error occurred. Please try signing in again.");
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }
    } catch {
      toast.error("An error occurred during sign in");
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

      const callbackUrl = new URL("/auth", window.location.origin);

      if (safeRedirectPath !== "/") {
        localStorage.setItem(PENDING_OAUTH_REDIRECT_KEY, safeRedirectPath);
      } else {
        localStorage.removeItem(PENDING_OAUTH_REDIRECT_KEY);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        toast.error(error.message || "Google sign-in failed.");
        return;
      }
    } catch (error) {
      logger.warn("Google sign-in initialization failed", error);
      toast.error("Unable to start Google sign-in.");
    } finally {
      setLoading(false);
    }
  };

  const getStoredOAuthRedirect = () => {
    const redirect = localStorage.getItem(PENDING_OAUTH_REDIRECT_KEY);
    localStorage.removeItem(PENDING_OAUTH_REDIRECT_KEY);
    return redirect;
  };

  const handleOAuthCallback = async () => {
    setLoading(true);
    try {
      const oauthErrorMessage = readOAuthErrorFromHash();
      if (oauthErrorMessage) {
        clearTransientOAuthParams();
        toast.error(oauthErrorMessage);
        return;
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.user) {
        clearTransientOAuthParams();
        toast.error("Google sign-in callback failed. Please try again.");
        return;
      }

      try {
        const { data: statusData, errorMessage: statusError } =
          await invokeEdgeFunction("check-2fa-status", {
            body: { userId: session.user.id },
            session,
          });

        if (statusError || !statusData?.success) {
          logger.error("OAuth 2FA status check failed", statusError);
          clearTransientOAuthParams();
          toast.error("Security check failed. Please sign in again.");
          await supabase.auth.signOut();
          return;
        }

        if (statusData.enabled) {
          const twoFaEmail = String(statusData.email || session.user.email || "");
          const { data: sendData, errorMessage: sendError } =
            await invokeEdgeFunction("send-2fa-code", {
              body: {
                userId: session.user.id,
                email: twoFaEmail,
                type: "login",
              },
              session,
            });

          if (sendError || !sendData?.success) {
            logger.error(
              "Failed to send 2FA code in OAuth flow",
              sendError || sendData,
            );
            clearTransientOAuthParams();
            toast.error(
              sendError ||
                (typeof sendData?.error === "string" ? sendData.error : null) ||
                "Failed to send 2FA code. Please try again.",
            );
            await supabase.auth.signOut();
            return;
          }

          setLogin2FAEmail(twoFaEmail);
          setLogin2FAUserId(session.user.id);
          setShowLogin2FA(true);
          clearTransientOAuthParams();
          return;
        }

        clearTransientOAuthParams();
        const storedRedirect = getStoredOAuthRedirect();
        const redirectToUse = storedRedirect ?? safeRedirectPath;
        toast.success("Signed in with Google.");
        trackLogin("google");
        navigate(redirectToUse, { replace: true });
      } catch (innerError: any) {
        logger.error("OAuth flow processing error", innerError);
        clearTransientOAuthParams();
        toast.error("Unable to complete Google sign-in.");
        await supabase.auth.signOut();
      }
    } catch (error) {
      logger.error("OAuth callback verification failed", error);
      clearTransientOAuthParams();
      toast.error("Unable to complete Google sign-in.");
      await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (data: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
  }) => {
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

      // Always show OTP verification view for new signups to verify email
      // This ensures users must verify their email regardless of Supabase config
      try {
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
          // If it failed but user was created, they can still sign in and trigger verification later
          return;
        }

        setVerificationEmail(validation.data.email);
        // Security: MED-001 fix — removed setVerificationPassword
        setVerificationFullName(validation.data.fullName);
        setShowVerification(true);
        toast.info("Please verify your email address. OTP sent.");
        trackSignUp("email");
      } catch (verifyError: any) {
        logger.error("Verification email sending error", verifyError);
        toast.error("Failed to send verification code. Please try again.");
      }
    } catch {
      toast.error("An error occurred during sign up");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const { data, error } = await supabase.functions.invoke(
        "send-email-verification",
        {
          body: { email: verificationEmail },
        },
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
    } catch (err: any) {
      logger.error("Resend verification error", err);
      toast.error("Failed to resend code");
    }
  };

  return {
    loading,
    errors,
    setErrors,
    handleSignIn,
    handleGoogleSignIn,
    handleOAuthCallback,
    handleSignUp,
    handleResendVerification,
    // Verification state
    showVerification,
    setShowVerification,
    verificationEmail,
    // Security: MED-001 fix — removed verificationPassword from return
    verificationFullName,
    resetVerificationStates,
    // 2FA state
    showLogin2FA,
    setShowLogin2FA,
    login2FAEmail,
    login2FAUserId,
    reset2FAStates,
  };
};
