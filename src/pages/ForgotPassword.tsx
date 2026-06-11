import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  ArrowRight,
  ArrowLeft,
  KeyRound,
  Check,
  X,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import { forgotPasswordSchema } from "@/shared/lib/validation/schemas";
import { toast } from "sonner";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/shared/ui/input-otp";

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
        : "bg-emerald-500";

  return (
    <div className="space-y-3 mt-4 p-4 bg-muted/50 rounded-2xl border border-border dark:border-border">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i <= strength ? strengthColor : "bg-secondary"}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span
          className={`text-[10px] font-bold uppercase tracking-wider ${strength <= 2 ? "text-red-500" : strength <= 4 ? "text-amber-500" : "text-emerald-500"}`}
        >
          Security Rank: {strengthLabel}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {requirements.map((req, i) => (
          <div
            key={i}
            className="flex items-center gap-2 text-[10px] font-medium"
          >
            <div
              className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${req.met ? "bg-emerald-500/10 text-emerald-500" : "bg-secondary text-muted-foreground"}`}
            >
              {req.met ? (
                <Check className="h-2.5 w-2.5" />
              ) : (
                <X className="h-2.5 w-2.5" />
              )}
            </div>
            <span
              className={
                req.met
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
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

type Step = "email" | "code" | "password" | "success";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [resending, setResending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    document.title = "Reset Password | Luxee Store";
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFieldErrors({});
    const validation = forgotPasswordSchema.safeParse({ email });
    if (!validation.success) {
      const errors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        errors[String(issue.path[0])] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "send-password-reset",
        {
          body: { email: validation.data.email },
        },
      );
      if (error) throw error;
      setEmail(validation.data.email);
      toast.success("Security code dispatched to your email");
      setStep("code");
      setCountdown(60);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to send reset code";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0) return;
    setResending(true);
    try {
      const { error } = await supabase.functions.invoke("send-password-reset", {
        body: { email },
      });
      if (error) throw error;
      toast.success("Verification token refreshed");
      setCountdown(60);
      setCode("");
    } catch (error: any) {
      toast.error("Failed to resend code");
    } finally {
      setResending(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6) {
      toast.error("Please enter the 6-digit code");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "verify-password-reset-code",
        {
          body: { email, code },
        },
      );
      if (error || !data?.valid) {
        toast.error(data?.error || "Invalid or expired code");
        setCode("");
        return;
      }
      setStep("password");
    } catch (error: any) {
      toast.error("Failed to verify code");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "verify-password-reset",
        {
          body: { email, code, newPassword },
        },
      );
      if (error || data?.error)
        throw new Error(
          error?.message || data?.error || "Failed to reset password",
        );
      toast.success("Access restored: Password reset complete");
      setStep("success");
    } catch (error: any) {
      toast.error(error.message);
      if (
        error.message.includes("expired") ||
        error.message.includes("Invalid")
      ) {
        setStep("code");
        setCode("");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted dark:bg-card">
      <Navigation />

      <main className="flex-grow flex items-center justify-center p-4 relative overflow-hidden">
        {/* Decorative Background */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-[10%] right-[10%] w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[120px]" />
          <div className="absolute bottom-[10%] left-[10%] w-[500px] h-[500px] bg-muted/5 rounded-full blur-[120px]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="bg-white/80 dark:bg-background/60 backdrop-blur-2xl rounded-[32px] p-8 shadow-2xl shadow-amber-500/5 border border-border">
            <AnimatePresence mode="wait">
              {step === "email" && (
                <motion.div
                  key="email"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-8"
                >
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-amber-600 to-slate-800 rounded-2xl mb-6 shadow-lg shadow-amber-500/20">
                      <KeyRound className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-display font-bold text-foreground">
                      Lost Access?
                    </h1>
                    <p className="text-sm text-muted-foreground mt-2">
                      Enter your email to receive recovery instructions
                    </p>
                  </div>

                  <form onSubmit={handleSendCode} className="space-y-6">
                    <div className="space-y-2">
                      <Label
                        htmlFor="email"
                        className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1"
                      >
                        Account Email
                      </Label>
                      <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground transition-colors group-focus-within:text-amber-600" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          aria-invalid={Boolean(fieldErrors.email)}
                          className="pl-12 h-14 bg-muted dark:bg-card border-border rounded-2xl focus:ring-2 focus:ring-amber-500/20"
                          required
                        />
                        {fieldErrors.email && (
                          <p className="text-xs font-medium text-destructive pl-1">
                            {fieldErrors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={loading}
                      className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-xl shadow-amber-500/20 transition-all active:scale-[0.98]"
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        "Initiate Recovery"
                      )}
                    </Button>
                  </form>

                  <div className="pt-4 border-t border-border dark:border-border">
                    <Button
                      variant="ghost"
                      onClick={() => navigate("/auth")}
                      className="w-full text-sm font-bold text-muted-foreground hover:text-amber-600 rounded-2xl"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back to Sign In
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === "code" && (
                <motion.div
                  key="code"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8 text-center"
                >
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/30 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
                      <Mail className="h-8 w-8" />
                    </div>
                    <h2 className="text-2xl font-display font-bold text-foreground">
                      Verify Identity
                    </h2>
                    <p className="text-sm text-muted-foreground mt-2">
                      Code dispatched to{" "}
                      <span className="font-bold text-amber-600">{email}</span>
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex justify-center">
                      <InputOTP maxLength={6} value={code} onChange={setCode}>
                        <InputOTPGroup className="gap-2">
                          {[0, 1, 2, 3, 4, 5].map((i) => (
                            <InputOTPSlot
                              key={i}
                              index={i}
                              className="h-14 w-12 text-2xl font-bold border-border bg-muted dark:bg-card rounded-xl focus:ring-2 focus:ring-amber-500/20"
                            />
                          ))}
                        </InputOTPGroup>
                      </InputOTP>
                    </div>

                    <Button
                      onClick={handleVerifyCode}
                      disabled={code.length !== 6 || loading}
                      className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-xl shadow-amber-500/20"
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        "Verify Token"
                      )}
                    </Button>

                    <div className="space-y-3">
                      <Button
                        variant="outline"
                        onClick={handleResendCode}
                        disabled={countdown > 0 || resending}
                        className="w-full h-12 rounded-2xl border-border"
                      >
                        {resending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : countdown > 0 ? (
                          `Resend available in ${countdown}s`
                        ) : (
                          "Request New Token"
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setStep("email")}
                        className="w-full text-muted-foreground text-xs font-bold uppercase tracking-widest"
                      >
                        Change Address
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === "password" && (
                <motion.div
                  key="password"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-primary text-primary-foreground text-white rounded-2xl mb-6 shadow-xl">
                      <Lock className="h-8 w-8" />
                    </div>
                    <h2 className="text-2xl font-display font-bold text-foreground">
                      Secure Access
                    </h2>
                    <p className="text-sm text-muted-foreground mt-2">
                      Create a new cryptographic password
                    </p>
                  </div>

                  <form onSubmit={handleResetPassword} className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2 relative">
                        <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                          New Password
                        </Label>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="h-14 bg-muted dark:bg-card border-border rounded-2xl pr-12"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-10 text-muted-foreground"
                        >
                          {showPassword ? (
                            <X className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>

                      {newPassword && (
                        <PasswordStrengthIndicator password={newPassword} />
                      )}

                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                          Confirm Password
                        </Label>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="h-14 bg-muted dark:bg-card border-border rounded-2xl"
                          required
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={
                        loading ||
                        newPassword !== confirmPassword ||
                        newPassword.length < 8
                      }
                      className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-2xl shadow-xl shadow-amber-500/20"
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        "Update Credentials"
                      )}
                    </Button>
                  </form>
                </motion.div>
              )}

              {step === "success" && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-8 text-center"
                >
                  <div className="flex justify-center">
                    <div className="w-20 h-20 bg-emerald-500 text-white rounded-[24px] flex items-center justify-center shadow-xl shadow-emerald-500/20">
                      <ShieldCheck className="h-10 w-10" />
                    </div>
                  </div>

                  <div>
                    <h2 className="text-2xl font-display font-bold text-foreground">
                      Account Restored
                    </h2>
                    <p className="text-sm text-muted-foreground mt-3">
                      Your identity has been verified and your password updated
                      successfully.
                    </p>
                  </div>

                  <Button
                    onClick={() => navigate("/auth")}
                    className="w-full h-14 bg-primary text-primary-foreground hover:bg-card text-white font-bold rounded-2xl transition-all"
                  >
                    Return to Login
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}

// Re-using Eye/EyeOff for the button toggle in step password
const Eye = ({ className }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
