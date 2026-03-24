import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Mail, ArrowRight, CheckCircle2, X, Crown, Sparkles, Gift } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useStoreSettings } from "@/contexts/StoreSettingsContext";

export const NewsletterPopup = () => {
  const { settings } = useStoreSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const hasSeenPopup = localStorage.getItem("newsletter-popup-seen");
    if (!hasSeenPopup) {
      const timer = setTimeout(() => setIsOpen(true), 8000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    localStorage.setItem("newsletter-popup-seen", "true");
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const { error } = await supabase.functions.invoke("newsletter-subscribe", {
        body: { email },
      });
      if (error) throw error;
      setIsSuccess(true);
      localStorage.setItem("newsletter-popup-seen", "true");
      toast.success(`Welcome to the ${settings.store_name} VIP Club!`);
      setTimeout(handleClose, 3000);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-md"
          />

          {/* Popup — bottom sheet on mobile, centered card on desktop */}
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.96 }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className="fixed z-[61] inset-x-0 bottom-0 sm:bottom-auto sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-full sm:max-w-2xl sm:w-[calc(100%-2rem)]"
          >
            <div className="relative flex flex-col sm:flex-row overflow-hidden rounded-t-3xl sm:rounded-3xl shadow-[0_32px_80px_rgba(0,0,0,0.35)]">

              {/* ── Left decorative panel (hidden on mobile) ── */}
              <div className="hidden sm:flex sm:w-[42%] relative flex-col justify-between p-8 overflow-hidden"
                style={{ background: "linear-gradient(145deg, hsl(25 85% 52%) 0%, hsl(35 90% 55%) 50%, hsl(45 85% 58%) 100%)" }}
              >
                {/* Decorative circles */}
                <div className="absolute -top-10 -left-10 w-48 h-48 rounded-full opacity-20"
                  style={{ background: "radial-gradient(circle, white 0%, transparent 70%)" }} />
                <div className="absolute -bottom-14 -right-10 w-56 h-56 rounded-full opacity-15"
                  style={{ background: "radial-gradient(circle, white 0%, transparent 70%)" }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full opacity-10"
                  style={{ background: "radial-gradient(circle, white 0%, transparent 70%)" }} />

                {/* Dot grid decoration */}
                <div className="absolute inset-0 opacity-10"
                  style={{
                    backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
                    backgroundSize: "18px 18px"
                  }} />

                {/* Content */}
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-8 h-8 bg-white/25 rounded-full flex items-center justify-center">
                      <Crown className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-white/90 text-xs font-bold tracking-widest uppercase">VIP Members</span>
                  </div>
                </div>

                <div className="relative z-10 flex flex-col items-center text-center">
                  {/* Big discount badge */}
                  <div className="mb-4">
                    <div className="text-white/60 text-xs font-semibold tracking-widest uppercase mb-1">Exclusive Welcome Offer</div>
                    <div className="text-white font-black leading-none" style={{ fontSize: "clamp(3rem, 6vw, 4.5rem)" }}>
                      15<span className="text-4xl align-top mt-2 inline-block">%</span>
                    </div>
                    <div className="text-white/90 text-lg font-bold -mt-1">OFF YOUR FIRST ORDER</div>
                  </div>

                  {/* Perks list */}
                  <div className="space-y-2 text-left w-full mt-4">
                    {["Early access to new arrivals", "Members-only flash sales", "Free express shipping"].map((perk) => (
                      <div key={perk} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-white/30 flex items-center justify-center flex-shrink-0">
                          <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                        </div>
                        <span className="text-white/85 text-xs">{perk}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="relative z-10">
                  <div className="flex items-center gap-1.5 justify-center">
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                    <span className="text-white/70 text-xs ml-1">12,400+ happy members</span>
                  </div>
                </div>
              </div>

              {/* ── Right form panel ── */}
              <div className="flex-1 bg-white dark:bg-neutral-950 p-7 sm:p-8 flex flex-col justify-center relative">
                {/* Close button */}
                <button
                  onClick={handleClose}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>

                <AnimatePresence mode="wait">
                  {!isSuccess ? (
                    <motion.div
                      key="form"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {/* Mobile-only offer badge */}
                      <div className="sm:hidden mb-5 flex items-center gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white"
                          style={{ background: "linear-gradient(135deg, hsl(25 85% 52%), hsl(45 85% 58%))" }}>
                          <Gift className="w-3 h-3" />
                          15% OFF YOUR FIRST ORDER
                        </div>
                      </div>

                      {/* Sparkle icon */}
                      <div className="mb-5 hidden sm:flex">
                        <div className="w-11 h-11 rounded-2xl flex items-center justify-center"
                          style={{ background: "linear-gradient(135deg, hsl(25 85% 52% / 0.12), hsl(45 85% 58% / 0.12))" }}>
                          <Sparkles className="w-5 h-5 text-orange-500" />
                        </div>
                      </div>

                      {/* Heading */}
                      <div className="mb-5">
                        <h2 className="text-2xl sm:text-2xl font-extrabold text-neutral-900 dark:text-white leading-tight tracking-tight mb-2">
                          Join the LUXE<br />
                          <span className="bg-clip-text text-transparent"
                            style={{ backgroundImage: "linear-gradient(135deg, hsl(25 85% 52%), hsl(45 85% 58%))" }}>
                            VIP Inner Circle
                          </span>
                        </h2>
                        <p className="text-neutral-500 dark:text-neutral-400 text-sm leading-relaxed">
                          Get your exclusive welcome discount plus early access to sales, new drops, and members-only events.
                        </p>
                      </div>

                      {/* Form */}
                      <form onSubmit={handleSubscribe} className="space-y-3">
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                          <Input
                            type="email"
                            placeholder="your@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="pl-10 h-12 bg-neutral-50 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700 rounded-xl text-sm focus-visible:ring-orange-400 focus-visible:border-orange-400"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full h-12 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed shadow-lg"
                          style={{
                            background: isSubmitting
                              ? "hsl(25 85% 52%)"
                              : "linear-gradient(135deg, hsl(25 85% 52%) 0%, hsl(35 90% 55%) 50%, hsl(45 85% 58%) 100%)",
                            boxShadow: "0 4px 20px hsl(25 85% 52% / 0.4)"
                          }}
                        >
                          {isSubmitting ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>
                              Claim My 15% Discount
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </form>

                      {/* Trust signals */}
                      <div className="mt-4 flex items-center justify-between">
                        <button
                          onClick={handleClose}
                          className="text-xs text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors underline-offset-2 hover:underline"
                        >
                          No thanks
                        </button>
                        <div className="flex items-center gap-1 text-neutral-400">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                          </svg>
                          <span className="text-xs">No spam, unsubscribe anytime</span>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: "spring", damping: 20, stiffness: 300 }}
                      className="flex flex-col items-center text-center py-6"
                    >
                      {/* Animated success ring */}
                      <div className="relative mb-5">
                        <div className="w-20 h-20 rounded-full flex items-center justify-center"
                          style={{ background: "linear-gradient(135deg, hsl(25 85% 52% / 0.12), hsl(45 85% 58% / 0.12))" }}>
                          <CheckCircle2 className="w-10 h-10 text-orange-500" />
                        </div>
                        <motion.div
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1.3, opacity: 0 }}
                          transition={{ duration: 1, repeat: 2 }}
                          className="absolute inset-0 rounded-full border-2 border-orange-400"
                        />
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-xs font-bold mb-3">
                        <Crown className="w-3 h-3" />
                        YOU'RE IN THE VIP CLUB
                      </div>

                      <h3 className="text-2xl font-extrabold text-neutral-900 dark:text-white mb-2">
                        Welcome to LUXE! 🎉
                      </h3>
                      <p className="text-neutral-500 dark:text-neutral-400 text-sm leading-relaxed max-w-xs">
                        Your <span className="font-bold text-orange-500">15% discount code</span> is on its way to your inbox. Check your email to claim it!
                      </p>

                      <div className="mt-6 w-full p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800">
                        <div className="text-xs text-neutral-400 mb-1">Your welcome code:</div>
                        <div className="font-mono font-bold text-lg text-neutral-900 dark:text-white tracking-widest">LUXE15</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
