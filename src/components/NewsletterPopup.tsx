import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { localStorage, STORAGE_KEYS } from "@/lib/storage";
import { X, Mail, Sparkles, Gift, ArrowRight, CheckCircle2, Star, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const POPUP_DELAY = 5000;
const POPUP_COOLDOWN = 7 * 24 * 60 * 60 * 1000;

interface NewsletterResponse {
  message?: string;
  error?: string;
  requestId?: string;
}

export const NewsletterPopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const checkPopupStatus = () => {
      try {
        const popupData = localStorage.getItem(STORAGE_KEYS.POPUP_SHOWN);
        if (!popupData) {
          schedulePopup();
          return;
        }

        const parsedData = JSON.parse(popupData);
        if (parsedData.subscribed) return;

        const now = Date.now();
        if (now - parsedData.timestamp > POPUP_COOLDOWN) {
          schedulePopup();
        }
      } catch (error) {
        schedulePopup();
      }
    };

    const schedulePopup = () => {
      const timer = setTimeout(() => {
        setIsOpen(true);
        updatePopupShown(false);
      }, POPUP_DELAY);
      return () => clearTimeout(timer);
    };

    checkPopupStatus();
  }, []);

  const updatePopupShown = useCallback((subscribed: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEYS.POPUP_SHOWN, JSON.stringify({
        timestamp: Date.now(),
        subscribed,
      }));
    } catch (error) {
      console.error("Error updating popup status:", error);
    }
  }, []);

  const validateEmail = (email: string): boolean => {
    if (!email.trim()) {
      setEmailError("Email is required");
      return false;
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      setEmailError("Please enter a valid email address");
      return false;
    }

    // Check for common typos
    const commonTypos: Record<string, string> = {
      "gmial.com": "gmail.com",
      "gmai.com": "gmail.com",
      "yahooo.com": "yahoo.com",
      "hotmial.com": "hotmail.com",
    };
    const domain = email.split("@")[1]?.toLowerCase();
    if (domain && commonTypos[domain]) {
      setEmailError(`Did you mean ${email.split("@")[0]}@${commonTypos[domain]}?`);
      return false;
    }

    setEmailError("");
    return true;
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke<NewsletterResponse>(
        'newsletter-subscribe',
        { body: { email: email.trim().toLowerCase() } }
      );

      if (error) {
        console.error("Function invocation error:", error);
        toast.error("Unable to connect. Please check your connection.");
        return;
      }

      if (data?.error) {
        console.error("Newsletter error:", data.error);
        if (data.error.includes("rate limit") || data.error.includes("Too many")) {
          toast.error("Too many attempts. Please try again later.");
        } else {
          toast.error(data.error);
        }
        return;
      }

      setIsSuccess(true);
      updatePopupShown(true);
      toast.success(data?.message || "Welcome to the Luxe List!");
    } catch (error) {
      console.error("Unexpected error:", error);
      toast.error("Something went wrong. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent
        className="max-w-md p-0 overflow-hidden border-0 shadow-2xl bg-transparent"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogTitle className="sr-only">Newsletter Subscription</DialogTitle>
        <DialogDescription className="sr-only">Subscribe to get 10% off your first order</DialogDescription>

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative px-6 py-12 md:p-0"
        >
          {/* Main container with deep glassmorphism */}
          <div className="relative bg-white/40 backdrop-blur-xl border border-white/60 rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
            {/* Animated Background Blobs */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  x: [0, 20, 0],
                  y: [0, -20, 0],
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-12 -right-12 w-48 h-48 bg-amber-200/40 rounded-full blur-3xl opacity-60"
              />
              <motion.div
                animate={{
                  scale: [1, 1.3, 1],
                  x: [0, -30, 0],
                  y: [0, 30, 0],
                }}
                transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute -bottom-16 -left-16 w-56 h-56 bg-rose-200/40 rounded-full blur-3xl opacity-60"
              />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-br from-white/20 via-transparent to-white/20" />
            </div>

            {/* Close button */}
            <div className="absolute right-6 top-6 z-20">
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-full bg-white/40 backdrop-blur-md border border-white/60 text-slate-600 hover:text-slate-900 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </button>
            </div>

            <div className="relative z-10 p-10 text-center space-y-8">
              <AnimatePresence mode="wait">
                {!isSuccess ? (
                  <motion.div
                    key="form-content"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-8"
                  >
                    {/* Header Icon */}
                    <motion.div
                      initial={{ scale: 0, rotate: -10 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
                      className="inline-flex items-center justify-center"
                    >
                      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400/20 to-orange-500/20 flex items-center justify-center border border-white/60 shadow-xl backdrop-blur-md">
                        <Mail className="h-10 w-10 text-amber-600" />
                      </div>
                    </motion.div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <span className="text-xs font-bold tracking-[0.2em] text-amber-600 uppercase">Special Invitation</span>
                        <h2 className="text-4xl font-display font-black text-slate-900 tracking-tight leading-tight">
                          Join the <span className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">Luxe List</span>
                        </h2>
                      </div>

                      <p className="text-slate-600 font-medium max-w-[280px] mx-auto text-lg leading-relaxed">
                        Get <span className="text-amber-600 font-bold">15% OFF</span> on your first order and exclusive access to new arrivals.
                      </p>
                    </div>

                    {/* Form */}
                    <form
                      onSubmit={handleSubscribe}
                      className="space-y-4 max-w-sm mx-auto"
                      noValidate
                    >
                      <div className="space-y-2 text-left">
                        <div className="relative group">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-amber-600 transition-colors" />
                          <Input
                            type="email"
                            placeholder="Your premium email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (emailError) setEmailError("");
                            }}
                            disabled={isSubmitting}
                            className={`pl-12 pr-4 h-14 bg-white/50 backdrop-blur-md border-white/60 rounded-2xl text-slate-900 placeholder:text-slate-400 shadow-sm focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500/30 transition-all ${emailError ? "border-rose-500/50 ring-4 ring-rose-500/10" : ""}`}
                          />
                        </div>
                        <AnimatePresence>
                          {emailError && (
                            <motion.p
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              className="text-xs font-bold text-rose-500 pl-4"
                            >
                              {emailError}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      <Button
                        type="submit"
                        disabled={isSubmitting || !email.trim()}
                        className="w-full h-14 bg-slate-900 text-white hover:bg-slate-800 rounded-2xl font-bold text-lg shadow-xl shadow-slate-900/10 transition-all active:scale-[0.98] group overflow-hidden"
                      >
                        {isSubmitting ? (
                          <div className="flex items-center gap-3">
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                              className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full"
                            />
                            <span>Verifying...</span>
                          </div>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            Claim Your Access
                            <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                          </span>
                        )}
                      </Button>
                    </form>

                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest pt-2">
                      Zero spam. Only pure luxury in your inbox.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success-content"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="py-8 space-y-6"
                  >
                    <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30 backdrop-blur-md">
                      <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-3xl font-display font-black text-slate-900">Welcome to Luxe</h3>
                      <p className="text-slate-600 font-medium leading-relaxed">
                        Thank you for joining. Check your inbox at <span className="text-slate-900 font-bold">{email}</span> for your exclusive welcome gift.
                      </p>
                    </div>
                    <Button
                      onClick={() => setIsOpen(false)}
                      className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold transition-all"
                    >
                      Start Shopping
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};
