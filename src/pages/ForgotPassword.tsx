import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Loader2, Mail, Lock, ArrowRight, ArrowLeft, KeyRound, Check, X, RefreshCw, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

// Password strength indicator
const PasswordStrengthIndicator = ({ password }: { password: string }) => {
  const requirements = [
    { label: "8+ characters", met: password.length >= 8 },
    { label: "Lowercase letter", met: /[a-z]/.test(password) },
    { label: "Uppercase letter", met: /[A-Z]/.test(password) },
    { label: "Number", met: /\d/.test(password) },
    { label: "Special character", met: /[@$!%*?&#^()_+=\-[\]{}|;:,.<>]/.test(password) },
  ];

  const strength = requirements.filter(r => r.met).length;
  const strengthLabel = strength <= 2 ? "Weak" : strength <= 4 ? "Good" : "Strong";
  const strengthColor = strength <= 2 ? "bg-red-500" : strength <= 4 ? "bg-amber-500" : "bg-green-500";

  return (
    <div className="space-y-2 mt-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${i <= strength ? strengthColor : "bg-muted"}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${strength <= 2 ? "text-red-500" : strength <= 4 ? "text-amber-500" : "text-green-500"}`}>
          {strengthLabel}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {requirements.map((req, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs">
            {req.met ? (
              <Check className="h-3 w-3 text-green-500" />
            ) : (
              <X className="h-3 w-3 text-muted-foreground" />
            )}
            <span className={req.met ? "text-green-600" : "text-muted-foreground"}>
              {req.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

type Step = 'email' | 'code' | 'password' | 'success';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    document.title = "Reset Password | Luxee Store";
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/', { replace: true });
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

    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    setLoading(true);
    try {
      const response = await supabase.functions.invoke('send-password-reset', {
        body: { email }
      });

      if (response.error) {
        toast.error(response.error.message || "Failed to send reset code");
        return;
      }

      toast.success("If an account exists, a reset code has been sent to your email.");
      setStep('code');
      setCountdown(60);
    } catch (error: any) {
      toast.error("Failed to send reset code");
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0) return;
    
    setResending(true);
    try {
      const response = await supabase.functions.invoke('send-password-reset', {
        body: { email }
      });

      if (response.error) {
        toast.error(response.error.message || "Failed to resend code");
        return;
      }

      toast.success("Reset code sent!");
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

    setStep('password');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    // Validate password strength
    const requirements = [
      newPassword.length >= 8,
      /[a-z]/.test(newPassword),
      /[A-Z]/.test(newPassword),
      /\d/.test(newPassword),
      /[@$!%*?&#^()_+=\-[\]{}|;:,.<>]/.test(newPassword),
    ];

    if (!requirements.every(Boolean)) {
      toast.error("Please meet all password requirements");
      return;
    }

    setLoading(true);
    try {
      const response = await supabase.functions.invoke('verify-password-reset', {
        body: { email, code, newPassword }
      });

      if (response.error || response.data?.error) {
        toast.error(response.error?.message || response.data?.error || "Failed to reset password");
        if (response.data?.error?.includes('expired') || response.data?.error?.includes('Invalid')) {
          setStep('code');
          setCode("");
        }
        return;
      }

      toast.success("Password reset successfully!");
      setStep('success');
    } catch (error: any) {
      toast.error("Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-amber-50 to-orange-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      <Navigation />

      <main className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50/50 to-pink-50 relative overflow-hidden">
        {/* Floating Decorative Orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute top-20 left-10 w-72 h-72 bg-amber-400/20 rounded-full blur-3xl"
            animate={{
              y: [0, -20, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute bottom-32 right-16 w-96 h-96 bg-pink-400/20 rounded-full blur-3xl"
            animate={{
              y: [0, 20, 0],
              scale: [1, 1.05, 1],
            }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />
        </div>

        <div className="relative z-10 py-16 px-4 min-h-[calc(100vh-80px)] flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-amber-500/10 border border-white/50 p-8">
              <AnimatePresence mode="wait">
                {step === 'email' && (
                  <motion.div
                    key="email"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="space-y-6"
                  >
                    <div className="text-center space-y-2">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-amber-500 to-pink-500 rounded-full shadow-lg shadow-amber-500/30 mb-4">
                        <KeyRound className="h-8 w-8 text-white" />
                      </div>
                      <h1 className="text-2xl font-display font-bold text-foreground">
                        Forgot Password?
                      </h1>
                      <p className="text-muted-foreground">
                        Enter your email and we'll send you a reset code.
                      </p>
                    </div>

                    <form onSubmit={handleSendCode} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-10 h-12 rounded-xl"
                            required
                          />
                        </div>
                      </div>

                      <Button
                        type="submit"
                        disabled={loading}
                        className="w-full h-12 bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/30"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            Send Reset Code
                            <ArrowRight className="ml-2 h-5 w-5" />
                          </>
                        )}
                      </Button>
                    </form>

                    <Button
                      variant="ghost"
                      onClick={() => navigate('/auth')}
                      className="w-full text-muted-foreground hover:text-foreground"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back to Sign In
                    </Button>
                  </motion.div>
                )}

                {step === 'code' && (
                  <motion.div
                    key="code"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6 text-center"
                  >
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-amber-500 to-pink-500 rounded-full shadow-lg shadow-amber-500/30">
                      <Mail className="h-8 w-8 text-white" />
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-2xl font-display font-bold text-foreground">
                        Check Your Email
                      </h2>
                      <p className="text-muted-foreground">
                        We've sent a 6-digit code to
                      </p>
                      <p className="font-semibold text-foreground bg-muted/50 px-4 py-2 rounded-lg inline-block">
                        {email}
                      </p>
                    </div>

                    <div className="space-y-4 pt-2">
                      <div className="flex justify-center">
                        <InputOTP
                          maxLength={6}
                          value={code}
                          onChange={(value) => setCode(value)}
                        >
                          <InputOTPGroup>
                            {[0, 1, 2, 3, 4, 5].map((index) => (
                              <InputOTPSlot
                                key={index}
                                index={index}
                                className="w-12 h-14 text-xl border-muted-foreground/30"
                              />
                            ))}
                          </InputOTPGroup>
                        </InputOTP>
                      </div>

                      <Button
                        onClick={handleVerifyCode}
                        disabled={code.length !== 6}
                        className="w-full h-12 bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/30"
                      >
                        Verify Code
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>

                      <p className="text-sm text-muted-foreground">
                        Code expires in 15 minutes
                      </p>

                      <Button
                        variant="outline"
                        onClick={handleResendCode}
                        disabled={countdown > 0 || resending}
                        className="w-full h-12 rounded-xl border-2 hover:bg-muted/50"
                      >
                        {resending ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Sending...
                          </>
                        ) : countdown > 0 ? (
                          <>
                            <RefreshCw className="mr-2 h-5 w-5" />
                            Resend in {countdown}s
                          </>
                        ) : (
                          <>
                            <RefreshCw className="mr-2 h-5 w-5" />
                            Resend Code
                          </>
                        )}
                      </Button>

                      <Button
                        variant="ghost"
                        onClick={() => setStep('email')}
                        className="w-full text-muted-foreground hover:text-foreground"
                      >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Change Email
                      </Button>
                    </div>
                  </motion.div>
                )}

                {step === 'password' && (
                  <motion.div
                    key="password"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div className="text-center space-y-2">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-amber-500 to-pink-500 rounded-full shadow-lg shadow-amber-500/30 mb-4">
                        <Lock className="h-8 w-8 text-white" />
                      </div>
                      <h2 className="text-2xl font-display font-bold text-foreground">
                        Set New Password
                      </h2>
                      <p className="text-muted-foreground">
                        Create a strong password for your account.
                      </p>
                    </div>

                    <form onSubmit={handleResetPassword} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input
                            id="newPassword"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter new password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="pl-10 pr-10 h-12 rounded-xl"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showPassword ? <X className="h-5 w-5" /> : <Check className="h-5 w-5" />}
                          </button>
                        </div>
                        {newPassword && <PasswordStrengthIndicator password={newPassword} />}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                          <Input
                            id="confirmPassword"
                            type={showPassword ? "text" : "password"}
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="pl-10 h-12 rounded-xl"
                            required
                          />
                        </div>
                        {confirmPassword && newPassword !== confirmPassword && (
                          <p className="text-xs text-red-500 flex items-center gap-1">
                            <X className="h-3 w-3" />
                            Passwords do not match
                          </p>
                        )}
                        {confirmPassword && newPassword === confirmPassword && (
                          <p className="text-xs text-green-500 flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            Passwords match
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        disabled={loading || newPassword !== confirmPassword}
                        className="w-full h-12 bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/30"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Resetting...
                          </>
                        ) : (
                          <>
                            Reset Password
                            <ArrowRight className="ml-2 h-5 w-5" />
                          </>
                        )}
                      </Button>
                    </form>

                    <Button
                      variant="ghost"
                      onClick={() => setStep('code')}
                      className="w-full text-muted-foreground hover:text-foreground"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                  </motion.div>
                )}

                {step === 'success' && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-6 text-center"
                  >
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full shadow-lg shadow-green-500/30">
                      <ShieldCheck className="h-10 w-10 text-white" />
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-2xl font-display font-bold text-foreground">
                        Password Reset Complete!
                      </h2>
                      <p className="text-muted-foreground">
                        Your password has been successfully reset. You can now sign in with your new password.
                      </p>
                    </div>

                    <Button
                      onClick={() => navigate('/auth')}
                      className="w-full h-12 bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/30"
                    >
                      Sign In Now
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </>
  );
}
