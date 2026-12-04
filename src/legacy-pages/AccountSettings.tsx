"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { motion, AnimatePresence } from "framer-motion";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/shared/ui/card";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import { toast } from "sonner";
import { supabase } from "@/shared/lib/supabase/client";
import { EmailTwoFactorSetup } from "@/features/auth/components/EmailTwoFactorSetup";
import { NotificationPreferences } from "@/app/providers/NotificationPreferences";
import {
  Mail,
  Phone,
  ShieldCheck,
  Lock,
  Bell,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Settings,
  Eye,
  EyeOff,
  User,
  Loader2,
  ChevronRight,
  Shield,
  RefreshCw,
} from "lucide-react";
import { PageLoader, Spinner } from "@/shared/ui/loading";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { Switch } from "@/shared/ui/switch";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";
import { logger } from "@/shared/lib/logger";

const AccountSettings = () => {
  const router = useRouter();
  const navigate = useCallback((path: string) => router.push(path), [router]);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("identity");

  // Form states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");

  // Verification states
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [needsPhoneVerification, setNeedsPhoneVerification] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingPhone, setPendingPhone] = useState("");
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);
  const [phoneResendCooldown, setPhoneResendCooldown] = useState(0);

  // Newsletter
  const [isSubscribedToNewsletter, setIsSubscribedToNewsletter] = useState<
    boolean | null
  >(null);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  // Loading states
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          navigate("/auth");
        } else {
          setUser(user);
          setNewEmail(user.email || "");
          setNewPhone(user.user_metadata?.phone || "");
          await checkNewsletterStatus(user.email || "");
        }
      } catch (err) {
        logger.error("Failed to check user", err);
        toast.error("Failed to load account settings. Please refresh.");
      }
      setLoading(false);
    };
    checkUser();
  }, [navigate]);

  // Cooldown timers
  useEffect(() => {
    if (emailResendCooldown > 0) {
      const timer = setTimeout(
        () => setEmailResendCooldown((prev) => prev - 1),
        1000,
      );
      return () => clearTimeout(timer);
    }
  }, [emailResendCooldown]);

  useEffect(() => {
    if (phoneResendCooldown > 0) {
      const timer = setTimeout(
        () => setPhoneResendCooldown((prev) => prev - 1),
        1000,
      );
      return () => clearTimeout(timer);
    }
  }, [phoneResendCooldown]);

  // Handlers
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Security update successful: Password has been changed");
      setNewPassword("");
      setConfirmPassword("");
    }
    setSavingPassword(false);
  };

  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newEmail === user!.email) {
      toast.info("This is already your current email address");
      return;
    }
    setSavingEmail(true);
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke(
        "check-otp-rate-limit",
        {
          body: {
            identifier: newEmail,
            otp_type: "email_change",
            action: "check",
          },
        },
      );
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error(
          rateLimitCheck.message ||
            "Too many attempts. Please try again later.",
        );
        setSavingEmail(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ email: newEmail });
      if (error) throw error;

      await supabase.functions
        .invoke("check-otp-rate-limit", {
          body: {
            identifier: newEmail,
            otp_type: "email_change",
            action: "record",
          },
        })
        .catch((err) => logger.warn("Rate limit record failed", err));

      setPendingEmail(newEmail);
      setNeedsEmailVerification(true);
      toast.success(
        "A verification code has been dispatched to your new email",
      );
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update email",
      );
    }
    setSavingEmail(false);
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emailOtp.length !== 6) {
      toast.error("Please enter the 6-digit verification code");
      return;
    }
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token: emailOtp,
        type: "email_change",
      });
      if (error) throw error;

      await supabase.functions
        .invoke("check-otp-rate-limit", {
          body: {
            identifier: newEmail,
            otp_type: "email_change",
            action: "reset",
          },
        })
        .catch((err) => logger.warn("Rate limit reset failed", err));

      toast.success("Identity verified: Your email has been updated");
      setNeedsEmailVerification(false);
      setEmailOtp("");
      setPendingEmail("");
      const {
        data: { user: updatedUser },
      } = await supabase.auth.getUser();
      if (updatedUser) setUser(updatedUser);
    } catch (error: unknown) {
      toast.error(
        "Invalid verification code. Please request a new one if needed.",
      );
    }
  };

  const handlePhoneChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPhone(true);
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke(
        "check-otp-rate-limit",
        {
          body: {
            identifier: newPhone,
            otp_type: "phone_change",
            action: "check",
          },
        },
      );
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error(
          rateLimitCheck.message ||
            "Security limit reached. Please try again later.",
        );
        setSavingPhone(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ phone: newPhone });
      if (error) throw error;

      await supabase.functions
        .invoke("check-otp-rate-limit", {
          body: {
            identifier: newPhone,
            otp_type: "phone_change",
            action: "record",
          },
        })
        .catch((err) => logger.warn("Rate limit record failed", err));

      setPendingPhone(newPhone);
      setNeedsPhoneVerification(true);
      toast.success("SMS verification code has been sent");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update phone",
      );
    }
    setSavingPhone(false);
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneOtp.length !== 6) {
      toast.error("Please enter the 6-digit code received via SMS");
      return;
    }
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: pendingPhone,
        token: phoneOtp,
        type: "phone_change",
      });
      if (error) throw error;

      await supabase.functions.invoke("check-otp-rate-limit", {
        body: {
          identifier: pendingPhone,
          otp_type: "phone_change",
          action: "reset",
        },
      });

      // Sync phone to profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ phone: pendingPhone })
        .eq("id", user!.id);

      if (profileError) logger.error("Profile sync error", profileError);

      toast.success("Communication update: Phone number verified");
      setNeedsPhoneVerification(false);
      setPhoneOtp("");
      setPendingPhone("");
      const {
        data: { user: updatedUser },
      } = await supabase.auth.getUser();
      if (updatedUser) setUser(updatedUser);
    } catch (error: unknown) {
      toast.error("Verification failed. Please check the code and try again.");
    }
  };

  const handleResendEmailOtp = async () => {
    if (emailResendCooldown > 0) return;
    try {
      const { error } = await supabase.auth.resend({
        type: "email_change",
        email: pendingEmail,
      });
      if (error) throw error;
      toast.success("A fresh verification code has been sent");
      setEmailResendCooldown(60);
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to resend code",
      );
    }
  };

  const handleResendPhoneOtp = async () => {
    if (phoneResendCooldown > 0) return;
    try {
      const { error } = await supabase.auth.resend({
        type: "phone_change",
        phone: pendingPhone,
      });
      if (error) throw error;
      toast.success("A new SMS code has been dispatched");
      setPhoneResendCooldown(60);
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to resend SMS",
      );
    }
  };

  const checkNewsletterStatus = async (email: string) => {
    try {
      setCheckingSubscription(true);
      const { data, error } = await supabase
        .from("newsletter_subscribers")
        .select("subscribed")
        .eq("email", email)
        .maybeSingle();

      if (error) {
        logger.error("Newsletter check error", error);
        return;
      }
      setIsSubscribedToNewsletter(data?.subscribed ?? false);
    } catch (error) {
      logger.error("Newsletter catch error", error);
    } finally {
      setCheckingSubscription(false);
    }
  };

  const handleNewsletterToggle = async (subscribe: boolean) => {
    try {
      const fn = subscribe ? "newsletter-subscribe" : "newsletter-unsubscribe";
      const { error } = await supabase.functions.invoke(fn, {
        body: { email: user!.email },
      });
      if (error) throw error;
      setIsSubscribedToNewsletter(subscribe);
      toast.success(
        subscribe
          ? "Subscription activated! Welcome to Luxee news"
          : "You have been unsubscribed from our newsletter",
      );
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update subscription",
      );
    }
  };

  const handleDeleteAccount = () => {
    const toastId = toast(
      <div className="flex flex-col gap-3">
        <p className="font-bold text-foreground">Confirm Account Deletion</p>
        <p className="text-sm text-muted-foreground">
          This action is permanent and cannot be undone.
        </p>
        <div className="flex gap-2">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              toast.dismiss(toastId);
              toast.info(
                "Please contact support@luxee.pk for manual account verification and deletion.",
              );
            }}
          >
            Confirm Delete
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => toast.dismiss(toastId)}
          >
            Cancel
          </Button>
        </div>
      </div>,
      { duration: 10000 },
    );
  };

  if (loading) return <PageLoader />;

  // VERIFICATION SCREENS
  if (needsEmailVerification || needsPhoneVerification) {
    const isEmail = needsEmailVerification;
    const pendingVal = isEmail ? pendingEmail : pendingPhone;

    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navigation />
        <main className="grow container mx-auto px-4 py-16 flex items-center justify-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md"
          >
            <Card className="bg-slate-900/50 border border-slate-700/60 shadow-2xl rounded-2xl overflow-hidden">
              <CardHeader className="text-center pb-6 border-b border-slate-700/50">
                <div className="w-16 h-16 bg-linear-to-br from-primary to-primary/40 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
                  {isEmail ? (
                    <Mail className="h-8 w-8 text-primary-foreground" />
                  ) : (
                    <Phone className="h-8 w-8 text-primary-foreground" />
                  )}
                </div>
                <CardTitle className="text-2xl font-display font-bold text-foreground">
                  Verify {isEmail ? "Email" : "Phone"}
                </CardTitle>
                <CardDescription className="text-sm mt-3 text-muted-foreground">
                  Enter the code sent to{" "}
                  <span className="font-semibold text-primary">
                    {pendingVal}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-8 space-y-8 text-center">
                <form
                  onSubmit={isEmail ? handleVerifyEmail : handleVerifyPhone}
                  className="space-y-8"
                >
                  <div className="flex justify-center">
                    <InputOTP
                      maxLength={6}
                      value={isEmail ? emailOtp : phoneOtp}
                      onChange={isEmail ? setEmailOtp : setPhoneOtp}
                    >
                      <InputOTPGroup className="gap-2">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <InputOTPSlot
                            key={i}
                            index={i}
                            className="h-14 w-12 text-2xl font-display font-bold bg-slate-800/60 border-slate-700 text-foreground rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <div className="flex flex-col gap-3">
                    <Button
                      type="submit"
                      className="h-11 bg-primary text-primary-foreground font-semibold rounded-lg shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:bg-primary/90 transition-all"
                    >
                      <CheckCircle2 className="mr-2 h-5 w-5" />
                      Verify Code
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        isEmail
                          ? setNeedsEmailVerification(false)
                          : setNeedsPhoneVerification(false)
                      }
                      className="h-11 rounded-lg text-slate-400 font-semibold hover:text-foreground hover:bg-slate-800/50"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={
                      isEmail ? handleResendEmailOtp : handleResendPhoneOtp
                    }
                    disabled={
                      (isEmail ? emailResendCooldown : phoneResendCooldown) > 0
                    }
                    className="w-full text-primary text-xs font-bold uppercase tracking-widest hover:bg-primary/10"
                  >
                    {(isEmail ? emailResendCooldown : phoneResendCooldown) > 0
                      ? `Resend in ${isEmail ? emailResendCooldown : phoneResendCooldown}s`
                      : "Resend Code"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navigation />
        <main className="grow container mx-auto px-4 py-12 relative z-10">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Background Decor */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-125 h-125 bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-125 h-125 bg-muted/5 rounded-full blur-[120px]" />
      </div>

      <Navigation />

      <main className="grow container mx-auto px-4 py-12 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12"
          >
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6 font-medium text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Profile
            </Link>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary to-primary/40 flex items-center justify-center shadow-xl shadow-primary/20 shrink-0">
                <Settings className="h-7 w-7 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
                  Account Control
                </h1>
                <p className="text-muted-foreground mt-1 font-light">
                  Manage your security and preferences
                </p>
              </div>
            </div>
          </motion.div>

          {/* Two Column Layout: Sidebar + Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8">
            {/* LEFT SIDEBAR */}
            <aside className="space-y-6">
              {/* Profile Summary Card */}
              <Card className="bg-slate-900/40 border border-slate-700/50 rounded-2xl overflow-hidden shadow-xl">
                <CardContent className="p-6 text-center">
                  <div className="w-20 h-20 rounded-full bg-linear-to-br from-primary to-primary/40 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
                    <span className="text-2xl font-display font-bold text-primary-foreground">
                      {user.email?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <p className="font-semibold text-foreground truncate">
                    {user.email}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Member since{" "}
                    {new Date(user.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <Badge
                    className={cn(
                      "mt-4 inline-block",
                      user.email_confirmed_at
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/30",
                    )}
                  >
                    {user.email_confirmed_at ? "✓ Verified" : "⏳ Pending"}
                  </Badge>
                </CardContent>
              </Card>

              {/* Sidebar Navigation */}
              <Card className="bg-slate-900/30 border border-slate-700/50 rounded-2xl overflow-hidden shadow-lg p-2">
                <nav className="space-y-1">
                  {[
                    { id: "identity", label: "Identity", icon: User },
                    { id: "security", label: "Security", icon: ShieldCheck },
                    { id: "alerts", label: "Alerts", icon: Bell },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
                        activeTab === tab.id
                          ? "bg-primary/20 text-primary border border-primary/30 shadow-lg shadow-primary/10"
                          : "text-muted-foreground hover:text-foreground hover:bg-slate-700/30 border border-transparent",
                      )}
                    >
                      <tab.icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </nav>
              </Card>
            </aside>

            {/* RIGHT MAIN CONTENT */}
            <div className="space-y-8">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <AnimatePresence mode="wait">
                  {/* IDENTITY TAB */}
                  <TabsContent value="identity" className="space-y-8 mt-0">
                    <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Email Section */}
                      <Card className="bg-slate-900/40 border border-slate-700/50 shadow-xl rounded-2xl overflow-hidden hover:border-slate-600/60 hover:shadow-2xl transition-all duration-300">
                        <CardHeader className="border-b border-slate-700/50 pb-5">
                          <div className="flex justify-between items-start gap-3">
                            <div className="flex gap-3 items-start flex-1">
                              <div className="p-3 bg-primary/20 text-primary rounded-xl shrink-0">
                                <Mail className="h-5 w-5" />
                              </div>
                              <div className="min-w-0">
                                <CardTitle className="text-lg font-display font-bold text-foreground">
                                  Email Address
                                </CardTitle>
                                <CardDescription className="text-xs text-muted-foreground mt-1">
                                  Your primary account identifier
                                </CardDescription>
                              </div>
                            </div>
                            {user.email_confirmed_at ? (
                              <span className="text-[10px] font-bold uppercase tracking-widest bg-emerald-500/20 text-emerald-300 px-3 py-1.5 rounded-full border border-emerald-500/30 shrink-0">
                                ✓ Verified
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold uppercase tracking-widest bg-amber-500/20 text-amber-300 px-3 py-1.5 rounded-full border border-amber-500/30 shrink-0">
                                ⏳ Pending
                              </span>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                          <form
                            onSubmit={handleEmailChange}
                            className="space-y-5"
                          >
                            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                              <Label className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">
                                Currently Active
                              </Label>
                              <p className="font-semibold text-foreground mt-2">
                                {user.email}
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label
                                htmlFor="newEmail"
                                className="text-xs uppercase tracking-wider font-semibold text-slate-400"
                              >
                                New Email Address
                              </Label>
                              <Input
                                id="newEmail"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                                placeholder="name@example.com"
                                className="h-11 bg-slate-800/60 border-slate-700 text-foreground placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary/60 focus:bg-slate-800/80 transition-colors"
                              />
                            </div>
                            <Button
                              type="submit"
                              disabled={savingEmail || newEmail === user.email}
                              className="w-full h-11 bg-primary text-primary-foreground font-semibold rounded-lg shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {savingEmail ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  Updating...
                                </>
                              ) : (
                                "Update Email"
                              )}
                            </Button>
                          </form>
                        </CardContent>
                      </Card>

                      {/* Phone Section */}
                      <Card className="bg-slate-900/40 border border-slate-700/50 shadow-xl rounded-2xl overflow-hidden hover:border-slate-600/60 hover:shadow-2xl transition-all duration-300">
                        <CardHeader className="border-b border-slate-700/50 pb-5">
                          <div className="flex gap-3 items-start">
                            <div className="p-3 bg-primary/20 text-primary rounded-xl shrink-0">
                              <Phone className="h-5 w-5" />
                            </div>
                            <div>
                              <CardTitle className="text-lg font-display font-bold text-foreground">
                                Phone Number
                              </CardTitle>
                              <CardDescription className="text-xs text-muted-foreground mt-1">
                                For SMS alerts & delivery updates
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                          <form
                            onSubmit={handlePhoneChange}
                            className="space-y-5"
                          >
                            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                              <Label className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">
                                Current Number
                              </Label>
                              <p className="font-semibold text-foreground mt-2">
                                {user.user_metadata?.phone || "Not set"}
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label
                                htmlFor="newPhone"
                                className="text-xs uppercase tracking-wider font-semibold text-slate-400"
                              >
                                New Phone Number
                              </Label>
                              <Input
                                id="newPhone"
                                value={newPhone}
                                onChange={(e) => setNewPhone(e.target.value)}
                                placeholder="+1 (555) 000-0000"
                                className="h-11 bg-slate-800/60 border-slate-700 text-foreground placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary/60 focus:bg-slate-800/80 transition-colors"
                              />
                            </div>
                            <Button
                              type="submit"
                              disabled={savingPhone}
                              className="w-full h-11 bg-primary text-primary-foreground font-semibold rounded-lg shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {savingPhone ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  Updating...
                                </>
                              ) : (
                                "Update Phone"
                              )}
                            </Button>
                          </form>
                        </CardContent>
                      </Card>
                    </section>
                  </TabsContent>

                  {/* SECURITY TAB */}
                  <TabsContent value="security" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* 2FA SETUP */}
                      <div className="lg:col-span-1">
                        <EmailTwoFactorSetup />
                      </div>

                      {/* Password Section */}
                      <Card className="bg-slate-900/40 border border-slate-700/50 shadow-xl rounded-2xl overflow-hidden hover:border-slate-600/60 hover:shadow-2xl transition-all duration-300">
                        <CardHeader className="border-b border-slate-700/50 pb-5">
                          <div className="flex gap-3 items-start">
                            <div className="p-3 bg-primary/20 text-primary rounded-xl shrink-0">
                              <Lock className="h-5 w-5" />
                            </div>
                            <div>
                              <CardTitle className="text-lg font-display font-bold text-foreground">
                                Change Password
                              </CardTitle>
                              <CardDescription className="text-xs text-muted-foreground mt-1">
                                Update your account password
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                          <form
                            onSubmit={handlePasswordChange}
                            className="space-y-5"
                          >
                            <div className="space-y-2 relative">
                              <Label
                                htmlFor="newPassword"
                                className="text-xs uppercase tracking-wider font-semibold text-slate-400"
                              >
                                New Password
                              </Label>
                              <Input
                                id="newPassword"
                                type={showPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="••••••••"
                                className="h-11 bg-slate-800/60 border-slate-700 text-foreground placeholder:text-slate-500 rounded-lg pr-10 focus:ring-2 focus:ring-primary/50 focus:border-primary/60 focus:bg-slate-800/80 transition-colors"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-10 text-slate-400 hover:text-slate-300 transition-colors"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                            <div className="space-y-2">
                              <Label
                                htmlFor="confirmPassword"
                                className="text-xs uppercase tracking-wider font-semibold text-slate-400"
                              >
                                Confirm Password
                              </Label>
                              <Input
                                id="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) =>
                                  setConfirmPassword(e.target.value)
                                }
                                placeholder="••••••••"
                                className="h-11 bg-slate-800/60 border-slate-700 text-foreground placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary/60 focus:bg-slate-800/80 transition-colors"
                              />
                            </div>
                            <Button
                              type="submit"
                              disabled={
                                savingPassword ||
                                !newPassword ||
                                !confirmPassword
                              }
                              className="w-full h-11 bg-primary text-primary-foreground font-semibold rounded-lg shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {savingPassword ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                  Updating...
                                </>
                              ) : (
                                "Change Password"
                              )}
                            </Button>
                          </form>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  {/* ALERTS TAB */}
                  <TabsContent value="alerts" className="space-y-8 mt-0">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* NOTIFICATIONS */}
                      <div className="lg:col-span-1">
                        <NotificationPreferences />
                      </div>

                      {/* Newsletter Section */}
                      <Card className="bg-slate-900/40 border border-slate-700/50 shadow-xl rounded-2xl overflow-hidden hover:border-slate-600/60 hover:shadow-2xl transition-all duration-300 self-start">
                        <CardHeader className="border-b border-slate-700/50 pb-5">
                          <div className="flex gap-3 items-start">
                            <div className="p-3 bg-primary/20 text-primary rounded-xl shrink-0">
                              <Bell className="h-5 w-5" />
                            </div>
                            <div>
                              <CardTitle className="text-lg font-display font-bold text-foreground">
                                Luxee Insiders
                              </CardTitle>
                              <CardDescription className="text-xs text-muted-foreground mt-1">
                                Exclusive deals & new drops
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                          {checkingSubscription ? (
                            <div className="flex items-center justify-center py-8 gap-3 text-muted-foreground">
                              <RefreshCw className="h-5 w-5 animate-spin" />
                              <span className="font-semibold text-sm">
                                Loading...
                              </span>
                            </div>
                          ) : (
                            <div className="space-y-6">
                              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
                                <div className="flex-1">
                                  <p className="font-semibold text-foreground text-sm">
                                    Newsletter Subscription
                                  </p>
                                  <p className="text-xs text-muted-foreground mt-1">
                                    Get exclusive flash sales & collection drops
                                  </p>
                                </div>
                                <Switch
                                  checked={isSubscribedToNewsletter || false}
                                  onCheckedChange={handleNewsletterToggle}
                                  className="ml-4 shrink-0"
                                />
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </AnimatePresence>
              </Tabs>

              {/* Danger Zone - Always visible */}
              <section>
                <Card className="border border-destructive/40 bg-destructive/10 rounded-2xl overflow-hidden shadow-lg shadow-destructive/5">
                  <div className="p-6 border-b border-destructive/30 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex gap-4 items-start">
                      <div className="p-3.5 bg-destructive/20 text-destructive rounded-lg shrink-0">
                        <AlertCircle className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-display font-bold text-destructive">
                          Delete Account
                        </h3>
                        <p className="text-destructive/80 text-sm mt-2 max-w-md font-medium">
                          Once initiated, your account and all associated data
                          will be permanently deleted with no recovery option.
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      onClick={handleDeleteAccount}
                      className="h-11 px-6 bg-destructive/80 hover:bg-destructive text-destructive-foreground font-bold rounded-lg shadow-lg shadow-destructive/20 transition-all active:scale-95 shrink-0"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Account
                    </Button>
                  </div>
                </Card>
              </section>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AccountSettings;
