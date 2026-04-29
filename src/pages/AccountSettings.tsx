import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EmailTwoFactorSetup } from "@/components/EmailTwoFactorSetup";
import { NotificationPreferences } from "@/components/NotificationPreferences";
import {
  Mail, Phone, ShieldCheck, Lock, Bell, Trash2, CheckCircle2, AlertCircle,
  ArrowLeft, Settings, Eye, EyeOff, User, Loader2, ChevronRight, Shield, RefreshCw
} from "lucide-react";
import { PageLoader, Spinner } from "@/components/ui/loading";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { getErrorMessage } from "@/lib/utils";

const AccountSettings = () => {
  const navigate = useNavigate();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Supabase User; null-guarded by route effect, but typing as User|null requires deep callback refactor.
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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
  const [isSubscribedToNewsletter, setIsSubscribedToNewsletter] = useState<boolean | null>(null);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  // Loading states
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
      } else {
        setUser(user);
        setNewEmail(user.email || "");
        setNewPhone(user.user_metadata?.phone || "");
        await checkNewsletterStatus(user.email || "");
        setLoading(false);
      }
    };
    checkUser();
  }, [navigate]);

  // Cooldown timers
  useEffect(() => {
    if (emailResendCooldown > 0) {
      const timer = setTimeout(() => setEmailResendCooldown(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [emailResendCooldown]);

  useEffect(() => {
    if (phoneResendCooldown > 0) {
      const timer = setTimeout(() => setPhoneResendCooldown(prev => prev - 1), 1000);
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
    if (newEmail === user.email) {
      toast.info("This is already your current email address");
      return;
    }
    setSavingEmail(true);
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newEmail, otp_type: 'email_change', action: 'check' }
      });
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error(rateLimitCheck.message || "Too many attempts. Please try again later.");
        setSavingEmail(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ email: newEmail });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newEmail, otp_type: 'email_change', action: 'record' }
      });

      setPendingEmail(newEmail);
      setNeedsEmailVerification(true);
      toast.success("A verification code has been dispatched to your new email");
    } catch (error) {
      toast.error(getErrorMessage(error));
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
        type: 'email_change',
      });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: pendingEmail, otp_type: 'email_change', action: 'reset' }
      });

      toast.success("Identity verified: Your email has been updated");
      setNeedsEmailVerification(false);
      setEmailOtp("");
      setPendingEmail("");
      const { data: { user: updatedUser } } = await supabase.auth.getUser();
      if (updatedUser) setUser(updatedUser);
    } catch (error) {
      toast.error("Invalid verification code. Please request a new one if needed.");
    }
  };

  const handlePhoneChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPhone(true);
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newPhone, otp_type: 'phone_change', action: 'check' }
      });
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error(rateLimitCheck.message || "Security limit reached. Please try again later.");
        setSavingPhone(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({ phone: newPhone });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newPhone, otp_type: 'phone_change', action: 'record' }
      });

      setPendingPhone(newPhone);
      setNeedsPhoneVerification(true);
      toast.success("SMS verification code has been sent");
    } catch (error) {
      toast.error(getErrorMessage(error));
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
        type: 'phone_change',
      });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: pendingPhone, otp_type: 'phone_change', action: 'reset' }
      });

      // Sync phone to profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ phone: pendingPhone })
        .eq("id", user.id);

      if (profileError) console.error("Profile sync error:", profileError);

      toast.success("Communication update: Phone number verified");
      setNeedsPhoneVerification(false);
      setPhoneOtp("");
      setPendingPhone("");
      const { data: { user: updatedUser } } = await supabase.auth.getUser();
      if (updatedUser) setUser(updatedUser);
    } catch (error) {
      toast.error("Verification failed. Please check the code and try again.");
    }
  };

  const handleResendEmailOtp = async () => {
    if (emailResendCooldown > 0) return;
    try {
      const { error } = await supabase.auth.resend({ type: 'email_change', email: pendingEmail });
      if (error) throw error;
      toast.success("A fresh verification code has been sent");
      setEmailResendCooldown(60);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleResendPhoneOtp = async () => {
    if (phoneResendCooldown > 0) return;
    try {
      const { error } = await supabase.auth.resend({ type: 'phone_change', phone: pendingPhone });
      if (error) throw error;
      toast.success("A new SMS code has been dispatched");
      setPhoneResendCooldown(60);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const checkNewsletterStatus = async (email: string) => {
    try {
      setCheckingSubscription(true);
      const { data, error } = await supabase
        .from('newsletter_subscribers')
        .select('subscribed')
        .eq('email', email)
        .maybeSingle();

      if (error) {
        console.error("Newsletter check error:", error);
        return;
      }
      setIsSubscribedToNewsletter(data?.subscribed ?? false);
    } catch (error) {
      console.error("Newsletter catch error:", error);
    } finally {
      setCheckingSubscription(false);
    }
  };

  const handleNewsletterToggle = async (subscribe: boolean) => {
    try {
      const fn = subscribe ? 'newsletter-subscribe' : 'newsletter-unsubscribe';
      const { error } = await supabase.functions.invoke(fn, { body: { email: user.email } });
      if (error) throw error;
      setIsSubscribedToNewsletter(subscribe);
      toast.success(subscribe ? "Subscription activated! Welcome to Luxee news" : "You have been unsubscribed from our newsletter");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDeleteAccount = () => {
    const toastId = toast(
      <div className="flex flex-col gap-3">
        <p className="font-bold text-slate-900">Confirm Account Deletion</p>
        <p className="text-sm text-slate-500">This action is permanent and cannot be undone.</p>
        <div className="flex gap-2">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              toast.dismiss(toastId);
              toast.info("Please contact support@luxee.pk for manual account verification and deletion.");
            }}
          >
            Confirm Delete
          </Button>
          <Button variant="outline" size="sm" onClick={() => toast.dismiss(toastId)}>Cancel</Button>
        </div>
      </div>
      , { duration: 10000 });
  };

  if (loading) return <PageLoader />;

  // VERIFICATION SCREENS (Using same theme)
  if (needsEmailVerification || needsPhoneVerification) {
    const isEmail = needsEmailVerification;
    const pendingVal = isEmail ? pendingEmail : pendingPhone;

    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navigation />
        <main className="flex-grow container mx-auto px-4 py-16 flex items-center justify-center relative z-10">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md">
            <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
              <CardHeader className="text-center pb-8 border-b border-slate-100 dark:border-slate-800">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-600 to-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20">
                  {isEmail ? <Mail className="h-8 w-8 text-white" /> : <Phone className="h-8 w-8 text-white" />}
                </div>
                <CardTitle className="text-2xl font-display font-bold">Verify {isEmail ? "Email" : "Phone"}</CardTitle>
                <CardDescription className="text-base mt-2">
                  Security code dispatched to <span className="font-bold text-amber-600 dark:text-amber-400">{pendingVal}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-8 space-y-8 text-center">
                <form onSubmit={isEmail ? handleVerifyEmail : handleVerifyPhone} className="space-y-8">
                  <div className="flex justify-center">
                    <InputOTP maxLength={6} value={isEmail ? emailOtp : phoneOtp} onChange={isEmail ? setEmailOtp : setPhoneOtp}>
                      <InputOTPGroup className="gap-2">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <InputOTPSlot key={i} index={i} className="h-14 w-12 text-2xl font-bold border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500" />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <div className="flex flex-col gap-3">
                    <Button type="submit" className="h-12 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20">
                      <CheckCircle2 className="mr-2 h-5 w-5" />
                      Verify Security Code
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => isEmail ? setNeedsEmailVerification(false) : setNeedsPhoneVerification(false)} className="h-12 rounded-xl text-slate-500 font-semibold">
                      Back to Settings
                    </Button>
                  </div>

                  <Button type="button" variant="ghost" onClick={isEmail ? handleResendEmailOtp : handleResendPhoneOtp} disabled={(isEmail ? emailResendCooldown : phoneResendCooldown) > 0} className="w-full text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-widest">
                    {(isEmail ? emailResendCooldown : phoneResendCooldown) > 0
                      ? `Resend available in ${isEmail ? emailResendCooldown : phoneResendCooldown}s`
                      : "Request New Code"}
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Background Decor */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-slate-500/5 rounded-full blur-[120px]" />
      </div>

      <Navigation />

      <main className="flex-grow container mx-auto px-4 py-12 relative z-10">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <Link to="/profile" className="inline-flex items-center gap-2 text-slate-500 hover:text-amber-600 transition-colors mb-4 font-semibold text-sm">
                <ArrowLeft className="h-4 w-4" />
                Return to Profile
              </Link>
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-600 to-slate-800 flex items-center justify-center shadow-xl shadow-amber-500/20">
                  <Settings className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-display font-bold text-slate-900 dark:text-white">Account Control</h1>
                  <p className="text-slate-500 mt-1 font-medium">Manage your security architecture & preferences</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* LEFT COLUMN: Security & Identification */}
            <div className="lg:col-span-12 space-y-8">
              <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Email Section */}
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
                  <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div className="flex justify-between items-start">
                      <div className="flex gap-4 items-center">
                        <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-2xl text-amber-600">
                          <Mail className="h-5 w-5" />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-display font-bold">Email Address</CardTitle>
                          <CardDescription className="text-xs">Your primary identification</CardDescription>
                        </div>
                      </div>
                      {user.email_confirmed_at ? (
                        <span className="text-[10px] font-bold uppercase tracking-widest bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full border border-emerald-200">Verified</span>
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-widest bg-amber-100 text-amber-700 px-2 py-1 rounded-full border border-amber-200">Pending</span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <form onSubmit={handleEmailChange} className="space-y-4">
                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4">
                        <Label className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Currently Active</Label>
                        <p className="font-bold text-slate-900 dark:text-white mt-1">{user.email}</p>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="newEmail" className="text-xs font-bold pl-1">New email address</Label>
                        <Input id="newEmail" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Enter new email" className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-1 focus:ring-amber-500" />
                      </div>
                      <Button type="submit" disabled={savingEmail || newEmail === user.email} className="w-full h-11 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl transition-all">
                        {savingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : "Initiate Transfer"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {/* Phone Section */}
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
                  <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div className="flex gap-4 items-center">
                      <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl text-slate-900 dark:text-slate-100">
                        <Phone className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-display font-bold">Phone Network</CardTitle>
                        <CardDescription className="text-xs">For SMS alerts & delivery</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <form onSubmit={handlePhoneChange} className="space-y-4">
                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4">
                        <Label className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Registered Number</Label>
                        <p className="font-bold text-slate-900 dark:text-white mt-1">{user.user_metadata?.phone || "Registry empty"}</p>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="newPhone" className="text-xs font-bold pl-1">Updated number</Label>
                        <Input id="newPhone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+92 300 0000000" className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-1 focus:ring-slate-500" />
                      </div>
                      <Button type="submit" disabled={savingPhone} className="w-full h-11 bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 text-white font-semibold rounded-xl transition-all">
                        {savingPhone ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Identity"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </section>

              {/* Security Core: Password & 2FA */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* 2FA SETUP (Already refactored) */}
                <div className="md:col-span-1">
                  <EmailTwoFactorSetup />
                </div>

                {/* Password Section */}
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
                  <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div className="flex gap-4 items-center">
                      <div className="p-3 bg-slate-900 text-white rounded-2xl">
                        <Lock className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-display font-bold">Account Shield</CardTitle>
                        <CardDescription className="text-xs">Cryptographic access control</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                      <div className="space-y-1.5 relative">
                        <Label htmlFor="newPassword" className="text-xs font-bold pl-1">Generate new password</Label>
                        <Input id="newPassword" type={showPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl pr-10" />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[34px] text-slate-400 hover:text-amber-600">
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="confirmPassword" className="text-xs font-bold pl-1">Confirm hash</Label>
                        <Input id="confirmPassword" type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className="h-11 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl" />
                      </div>
                      <Button type="submit" disabled={savingPassword || !newPassword || !confirmPassword} className="w-full h-11 bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 text-white font-semibold rounded-xl">
                        {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Security Hash"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>

              {/* Preferences: Notifications & Newsletter */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* PREFERENCES (Already refactored) */}
                <div className="md:col-span-1">
                  <NotificationPreferences />
                </div>

                {/* Newsletter Section */}
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden self-start">
                  <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div className="flex gap-4 items-center">
                      <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl">
                        <Bell className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-display font-bold">Luxee Insiders</CardTitle>
                        <CardDescription className="text-xs">Flash sales & new collection drops</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
                    {checkingSubscription ? (
                      <div className="flex items-center justify-center py-6 gap-3 text-slate-500">
                        <RefreshCw className="h-5 w-5 animate-spin" />
                        <span className="font-semibold text-sm">Querying status...</span>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">Broadcast Status</p>
                            <p className="text-xs text-slate-500">{isSubscribedToNewsletter ? "Actively receiving updates" : "Muted broadcast"}</p>
                          </div>
                          <div className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border border-current shadow-sm ${isSubscribedToNewsletter ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                            {isSubscribedToNewsletter ? 'Subscribed' : 'Off'}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleNewsletterToggle(!isSubscribedToNewsletter)}
                          className={`w-full h-11 rounded-xl font-bold transition-all shadow-lg ${isSubscribedToNewsletter
                            ? "bg-white border border-slate-200 text-slate-900 hover:bg-slate-50"
                            : "bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:shadow-amber-500/20"
                            }`}
                        >
                          {isSubscribedToNewsletter ? "Deactivate Subscription" : "Join the Collective"}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Danger Zone */}
              <section>
                <Card className="border-red-100 dark:border-red-900/30 bg-red-50/5 dark:bg-red-950/5 rounded-3xl overflow-hidden shadow-xl shadow-red-500/5">
                  <header className="p-8 border-b border-red-50 dark:border-red-900/20 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex gap-5 items-start">
                      <div className="p-4 bg-red-600 text-white rounded-2xl shadow-lg shadow-red-500/20">
                        <AlertCircle className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="text-xl font-display font-bold text-red-600">Administrative Termination</h3>
                        <p className="text-red-700/60 dark:text-red-400/60 text-sm mt-1 max-w-md font-medium">Once initiated, account removal deletes all orders, addresses, and history with no path for recovery.</p>
                      </div>
                    </div>
                    <Button variant="destructive" onClick={handleDeleteAccount} className="h-12 px-8 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/20 transition-all active:scale-95">
                      <Trash2 className="mr-2 h-5 w-5" />
                      Delete Luxee Identity
                    </Button>
                  </header>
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
