import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
import { Mail, Phone, ShieldCheck, Sparkles, Lock, Bell, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const AccountSettings = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [needsPhoneVerification, setNeedsPhoneVerification] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingPhone, setPendingPhone] = useState("");
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);
  const [phoneResendCooldown, setPhoneResendCooldown] = useState(0);
  const [isSubscribedToNewsletter, setIsSubscribedToNewsletter] = useState<boolean | null>(null);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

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
    if (newPassword !== confirmPassword) {
      toast.error("New passwords don't match");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newEmail, otp_type: 'email_change', action: 'check' }
      });
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error(rateLimitCheck.message || "Too many attempts. Try again later.");
        return;
      }

      const { error } = await supabase.auth.updateUser({ email: newEmail });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newEmail, otp_type: 'email_change', action: 'record' }
      });

      setPendingEmail(newEmail);
      setNeedsEmailVerification(true);
      toast.success("Check your email for the 6-digit code!");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emailOtp.length !== 6) {
      toast.error("Enter a 6-digit code");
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

      toast.success("Email updated successfully!");
      setNeedsEmailVerification(false);
      setEmailOtp("");
      setPendingEmail("");
    } catch (error: any) {
      toast.error("Invalid code. Try again.");
    }
  };

  const handlePhoneChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newPhone, otp_type: 'phone_change', action: 'check' }
      });
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error(rateLimitCheck.message || "Too many attempts. Try again later.");
        return;
      }

      const { error } = await supabase.auth.updateUser({ phone: newPhone });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: newPhone, otp_type: 'phone_change', action: 'record' }
      });

      setPendingPhone(newPhone);
      setNeedsPhoneVerification(true);
      toast.success("Check your phone for the SMS code!");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleVerifyPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneOtp.length !== 6) {
      toast.error("Enter a 6-digit code");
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

      toast.success("Phone updated successfully!");
      setNeedsPhoneVerification(false);
      setPhoneOtp("");
      setPendingPhone("");
    } catch (error: any) {
      toast.error("Invalid code. Try again.");
    }
  };

  const handleResendEmailOtp = async () => {
    if (emailResendCooldown > 0) return;
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: pendingEmail, otp_type: 'email_change', action: 'check' }
      });
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error("Too many requests. Wait before retrying.");
        return;
      }

      const { error } = await supabase.auth.resend({ type: 'email_change', email: pendingEmail });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: pendingEmail, otp_type: 'email_change', action: 'record' }
      });

      toast.success("New code sent!");
      setEmailResendCooldown(60);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleResendPhoneOtp = async () => {
    if (phoneResendCooldown > 0) return;
    try {
      const { data: rateLimitCheck } = await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: pendingPhone, otp_type: 'phone_change', action: 'check' }
      });
      if (rateLimitCheck && !rateLimitCheck.allowed) {
        toast.error("Too many requests. Wait before retrying.");
        return;
      }

      const { error } = await supabase.auth.resend({ type: 'phone_change', phone: pendingPhone });
      if (error) throw error;

      await supabase.functions.invoke('check-otp-rate-limit', {
        body: { identifier: pendingPhone, otp_type: 'phone_change', action: 'record' }
      });

      toast.success("New code sent via SMS!");
      setPhoneResendCooldown(60);
    } catch (error: any) {
      toast.error(error.message);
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
      if (error && error.code !== 'PGRST116') throw error;
      setIsSubscribedToNewsletter(data?.subscribed ?? false);
    } catch (error) {
      console.error(error);
      setIsSubscribedToNewsletter(false);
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
      toast.success(subscribe ? "Subscribed!" : "Unsubscribed!");
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDeleteAccount = () => {
    if (confirm("Delete your account? This cannot be undone.")) {
      toast.info("Contact support to delete your account.");
    }
  };

  if (!user) return null;

  // Verification Screens
  if (needsEmailVerification) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50 to-pink-50">
        <Navigation />
        <main className="flex-grow container mx-auto px-4 py-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto"
          >
            <Card className="bg-white/90 backdrop-blur-xl shadow-2xl border border-amber-100">
              <CardHeader className="text-center pb-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="inline-block p-4 rounded-full bg-gradient-to-r from-amber-100 to-pink-100 mb-4"
                >
                  <Mail className="h-8 w-8 text-amber-600" />
                </motion.div>
                <CardTitle className="text-2xl">Verify Your New Email</CardTitle>
                <CardDescription className="text-base">
                  Code sent to <span className="font-semibold text-amber-700">{pendingEmail}</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleVerifyEmail} className="space-y-6">
                  <Alert className="border-amber-200 bg-amber-50">
                    <ShieldCheck className="h-5 w-5 text-amber-600" />
                    <AlertDescription className="text-amber-800">
                      Enter the 6-digit code from your email.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-3">
                    <Label htmlFor="email-otp" className="text-lg font-semibold text-center block">Verification Code</Label>
                    <div className="flex justify-center">
                      <InputOTP
                        maxLength={6}
                        value={emailOtp}
                        onChange={setEmailOtp}
                        className="gap-3"
                      >
                        <InputOTPGroup className="gap-3">
                          <InputOTPSlot index={0} className="h-14 w-14 text-2xl font-bold border-2 border-amber-300 bg-amber-50 hover:border-amber-400 focus:border-amber-500 transition-all rounded-xl" />
                          <InputOTPSlot index={1} className="h-14 w-14 text-2xl font-bold border-2 border-amber-300 bg-amber-50 hover:border-amber-400 focus:border-amber-500 transition-all rounded-xl" />
                          <InputOTPSlot index={2} className="h-14 w-14 text-2xl font-bold border-2 border-amber-300 bg-amber-50 hover:border-amber-400 focus:border-amber-500 transition-all rounded-xl" />
                          <InputOTPSlot index={3} className="h-14 w-14 text-2xl font-bold border-2 border-amber-300 bg-amber-50 hover:border-amber-400 focus:border-amber-500 transition-all rounded-xl" />
                          <InputOTPSlot index={4} className="h-14 w-14 text-2xl font-bold border-2 border-amber-300 bg-amber-50 hover:border-amber-400 focus:border-amber-500 transition-all rounded-xl" />
                          <InputOTPSlot index={5} className="h-14 w-14 text-2xl font-bold border-2 border-amber-300 bg-amber-50 hover:border-amber-400 focus:border-amber-500 transition-all rounded-xl" />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="submit"
                      disabled={emailOtp.length !== 6}
                      className="flex-1 bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-bold h-12"
                    >
                      {emailOtp.length === 6 ? <CheckCircle2 className="mr-2 h-5 w-5" /> : null}
                      Verify Email
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setNeedsEmailVerification(false);
                        setEmailOtp("");
                      }}
                      className="h-12"
                    >
                      Cancel
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleResendEmailOtp}
                    disabled={emailResendCooldown > 0}
                    className="w-full text-amber-600 hover:text-amber-700"
                  >
                    {emailResendCooldown > 0 ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
                        Resend in {emailResendCooldown}s
                      </span>
                    ) : (
                      "Resend Code"
                    )}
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

  if (needsPhoneVerification) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50 to-pink-50">
        <Navigation />
        <main className="flex-grow container mx-auto px-4 py-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md mx-auto"
          >
            <Card className="bg-white/90 backdrop-blur-xl shadow-2xl border border-pink-100">
              <CardHeader className="text-center pb-8">
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="inline-block p-4 rounded-full bg-gradient-to-r from-pink-100 to-rose-100 mb-4"
                >
                  <Phone className="h-8 w-8 text-pink-600" />
                </motion.div>
                <CardTitle className="text-2xl">Verify Your New Phone</CardTitle>
                <CardDescription className="text-base">
                  SMS sent to <span className="font-semibold text-pink-700">{pendingPhone}</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleVerifyPhone} className="space-y-6">
                  <Alert className="border-pink-200 bg-pink-50">
                    <ShieldCheck className="h-5 w-5 text-pink-600" />
                    <AlertDescription className="text-pink-800">
                      Enter the 6-digit code from SMS.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-3">
                    <Label htmlFor="phone-otp" className="text-lg font-semibold text-center block">SMS Code</Label>
                    <div className="flex justify-center">
                      <InputOTP
                        maxLength={6}
                        value={phoneOtp}
                        onChange={setPhoneOtp}
                        className="gap-3"
                      >
                        <InputOTPGroup className="gap-3">
                          <InputOTPSlot index={0} className="h-14 w-14 text-2xl font-bold border-2 border-pink-300 bg-pink-50 hover:border-pink-400 focus:border-pink-500 transition-all rounded-xl" />
                          <InputOTPSlot index={1} className="h-14 w-14 text-2xl font-bold border-2 border-pink-300 bg-pink-50 hover:border-pink-400 focus:border-pink-500 transition-all rounded-xl" />
                          <InputOTPSlot index={2} className="h-14 w-14 text-2xl font-bold border-2 border-pink-300 bg-pink-50 hover:border-pink-400 focus:border-pink-500 transition-all rounded-xl" />
                          <InputOTPSlot index={3} className="h-14 w-14 text-2xl font-bold border-2 border-pink-300 bg-pink-50 hover:border-pink-400 focus:border-pink-500 transition-all rounded-xl" />
                          <InputOTPSlot index={4} className="h-14 w-14 text-2xl font-bold border-2 border-pink-300 bg-pink-50 hover:border-pink-400 focus:border-pink-500 transition-all rounded-xl" />
                          <InputOTPSlot index={5} className="h-14 w-14 text-2xl font-bold border-2 border-pink-300 bg-pink-50 hover:border-pink-400 focus:border-pink-500 transition-all rounded-xl" />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="submit"
                      disabled={phoneOtp.length !== 6}
                      className="flex-1 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold h-12"
                    >
                      {phoneOtp.length === 6 ? <CheckCircle2 className="mr-2 h-5 w-5" /> : null}
                      Verify Phone
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setNeedsPhoneVerification(false);
                        setPhoneOtp("");
                      }}
                      className="h-12"
                    >
                      Cancel
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleResendPhoneOtp}
                    disabled={phoneResendCooldown > 0}
                    className="w-full text-pink-600 hover:text-pink-700"
                  >
                    {phoneResendCooldown > 0 ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-pink-600 border-t-transparent rounded-full animate-spin" />
                        Resend in {phoneResendCooldown}s
                      </span>
                    ) : (
                      "Resend SMS"
                    )}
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

  // Main Settings
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50 to-pink-50">
      <Navigation />
      <main className="flex-grow container mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-amber-600 to-pink-600 bg-clip-text text-transparent mb-3">
              Account Settings
            </h1>
            <p className="text-lg text-gray-600">Manage your profile, security, and preferences</p>
          </div>

          <div className="grid gap-6 md:grid-cols-1">
            {/* Email */}
            <motion.div whileHover={{ y: -4 }}>
              <Card className="bg-white/80 backdrop-blur-xl border border-amber-100 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <Mail className="h-6 w-6 text-amber-600" />
                    Email Address
                  </CardTitle>
                  <CardDescription>Current: <span className="font-medium">{user.email}</span></CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleEmailChange} className="space-y-4">
                    <div>
                      <Label htmlFor="newEmail">New Email</Label>
                      <Input
                        id="newEmail"
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="you@cozy.pk"
                        className="bg-amber-50/50 border-amber-200 focus:border-amber-500"
                      />
                    </div>
                    <Button className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold">
                      Update Email
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

            {/* Phone */}
            <motion.div whileHover={{ y: -4 }}>
              <Card className="bg-white/80 backdrop-blur-xl border border-pink-100 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <Phone className="h-6 w-6 text-pink-600" />
                    Phone Number
                  </CardTitle>
                  <CardDescription>
                    Current: <span className="font-medium">{user.user_metadata?.phone || "Not set"}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePhoneChange} className="space-y-4">
                    <div>
                      <Label htmlFor="newPhone">New Phone (Pakistan)</Label>
                      <Input
                        id="newPhone"
                        type="tel"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        placeholder="+923001234567"
                        className="bg-pink-50/50 border-pink-200 focus:border-pink-500"
                      />
                    </div>
                    <Button className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-bold">
                      Update Phone
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

            {/* Password */}
            <motion.div whileHover={{ y: -4 }}>
              <Card className="bg-white/80 backdrop-blur-xl border border-amber-100 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <Lock className="h-6 w-6 text-amber-700" />
                    Change Password
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    <div>
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input
                        id="newPassword"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="bg-amber-50/50"
                      />
                    </div>
                    <div>
                      <Label htmlFor="confirmPassword">Confirm Password</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="bg-amber-50/50"
                      />
                    </div>
                    <Button className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-bold">
                      Update Password
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>

            <EmailTwoFactorSetup />
            <NotificationPreferences />

            {/* Newsletter */}
            <motion.div whileHover={{ y: -4 }}>
              <Card className="bg-white/80 backdrop-blur-xl border border-amber-100 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <Bell className="h-6 w-6 text-amber-600" />
                    Newsletter
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {checkingSubscription ? (
                    <div className="flex items-center gap-3 text-amber-600">
                      <div className="w-5 h-5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
                      <span>Loading subscription status...</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between p-5 rounded-2xl bg-gradient-to-r from-amber-50 to-pink-50 border border-amber-200">
                        <div>
                          <p className="font-bold text-gray-800">Cozy Updates</p>
                          <p className="text-sm text-gray-600">
                            {isSubscribedToNewsletter
                              ? "You're in the cozy loop!"
                              : "Join 50,000+ style lovers"}
                          </p>
                        </div>
                        <div className={`px-4 py-2 rounded-full font-bold text-sm ${
                          isSubscribedToNewsletter
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {isSubscribedToNewsletter ? 'Subscribed' : 'Not Subscribed'}
                        </div>
                      </div>

                      {isSubscribedToNewsletter ? (
                        <Button
                          variant="outline"
                          onClick={() => handleNewsletterToggle(false)}
                          className="w-full border-amber-300 text-amber-700 hover:bg-amber-50"
                        >
                          Unsubscribe
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handleNewsletterToggle(true)}
                          className="w-full bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-600 hover:to-pink-600 text-white font-bold"
                        >
                          Subscribe Now
                        </Button>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Danger Zone */}
            <motion.div whileHover={{ scale: 1.02 }}>
              <Card className="bg-white/80 backdrop-blur-xl border border-red-200 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-xl text-red-600">
                    <AlertCircle className="h-6 w-6" />
                    Danger Zone
                  </CardTitle>
                  <CardDescription>Irreversible actions</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="destructive"
                    onClick={handleDeleteAccount}
                    className="bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 font-bold"
                  >
                    <Trash2 className="mr-2 h-5 w-5" />
                    Delete Account
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default AccountSettings;
