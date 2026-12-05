import { useState, useEffect } from "react";
import { Input } from "@/shared/ui/input";
import { toast } from "sonner";
import {
  Mail,
  ArrowRight,
  CheckCircle2,
  X,
  Crown,
  Sparkles,
  Gift,
  Star,
  Lock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/shared/lib/supabase/client";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

const PERKS = [
  "Early access to new arrivals",
  "Members-only flash sales",
  "Free express shipping",
];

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
      const { error } = await supabase.functions.invoke(
        "newsletter-subscribe",
        {
          body: { email },
        },
      );
      if (error) throw error;
      setIsSuccess(true);
      localStorage.setItem("newsletter-popup-seen", "true");
      toast.success(`Welcome to the ${settings.store_name} VIP Club!`);
      setTimeout(handleClose, 3500);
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
            transition={{ duration: 0.25 }}
            onClick={handleClose}
            className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm"
          />

          {/* Centered modal — all screen sizes */}
          <div className="fixed inset-0 z-[61] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-[680px] overflow-hidden rounded-3xl shadow-[0_32px_80px_rgba(0,0,0,0.40)]"
            >
              {/* ── Left decorative panel (desktop only) ── */}
              <div
                className="hidden sm:flex w-[42%] relative flex-col justify-between p-8 overflow-hidden shrink-0"
                style={{
                  background:
                    "linear-gradient(150deg, hsl(20 85% 48%) 0%, hsl(35 92% 55%) 55%, hsl(45 88% 60%) 100%)",
                }}
              >
                {/* Blobs */}
                <div
                  className="absolute -top-12 -left-12 w-52 h-52 rounded-full opacity-20"
                  style={{
                    background:
                      "radial-gradient(circle, white 0%, transparent 70%)",
                  }}
                />
                <div
                  className="absolute -bottom-16 -right-10 w-60 h-60 rounded-full opacity-15"
                  style={{
                    background:
                      "radial-gradient(circle, white 0%, transparent 70%)",
                  }}
                />
                {/* Dot grid */}
                <div
                  className="absolute inset-0 opacity-[0.07]"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle, white 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                />

                {/* VIP label */}
                <div className="relative z-10 flex items-center gap-2">
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                    <Crown className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-white/90 text-xs font-bold tracking-widest uppercase">
                    VIP Members
                  </span>
                </div>

                {/* Discount + perks */}
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="mb-5">
                    <p className="text-white/60 text-[10px] font-bold tracking-widest uppercase mb-1">
                      Exclusive Welcome Offer
                    </p>
                    <div
                      className="text-white font-black"
                      style={{
                        fontSize: "clamp(3.5rem, 7vw, 5rem)",
                        lineHeight: 1,
                      }}
                    >
                      15
                      <span className="text-4xl align-top mt-2 inline-block">
                        %
                      </span>
                    </div>
                    <p className="text-white/90 text-base font-bold -mt-1">
                      OFF YOUR FIRST ORDER
                    </p>
                  </div>

                  <div className="space-y-2.5 text-left w-full mt-2">
                    {PERKS.map((perk) => (
                      <div key={perk} className="flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-white/85 text-xs">{perk}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stars */}
                <div className="relative z-10 flex items-center justify-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 text-white fill-white"
                    />
                  ))}
                  <span className="text-white/70 text-xs ml-1.5">
                    12,400+ happy members
                  </span>
                </div>
              </div>

              {/* ── Right form panel ── */}
              <div className="flex-1 bg-white dark:bg-neutral-950 p-6 sm:p-8 flex flex-col justify-center relative">
                {/* Close */}
                <button
                  onClick={handleClose}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-muted dark:bg-neutral-800 flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white hover:bg-muted dark:hover:bg-neutral-700 transition-all"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>

                <AnimatePresence mode="wait">
                  {!isSuccess ? (
                    <motion.div
                      key="form"
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.22 }}
                    >
                      {/* Mobile-only offer pill */}
                      <div className="sm:hidden mb-5">
                        <div
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold text-white shadow-lg"
                          style={{
                            background:
                              "linear-gradient(135deg, hsl(25 85% 52%), hsl(45 85% 58%))",
                          }}
                        >
                          <Gift className="w-3 h-3" />
                          15% OFF YOUR FIRST ORDER
                        </div>
                      </div>

                      {/* Sparkle icon — desktop only */}
                      <div className="hidden sm:flex mb-6">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center"
                          style={{
                            background:
                              "linear-gradient(135deg, hsl(25 85% 52% / 0.12), hsl(45 85% 58% / 0.12))",
                          }}
                        >
                          <Sparkles className="w-6 h-6 text-orange-500" />
                        </div>
                      </div>

                      <div className="mb-5">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-foreground dark:text-white leading-tight tracking-tight mb-2">
                          Join the {settings.store_name}
                          <br />
                          <span
                            className="bg-clip-text text-transparent"
                            style={{
                              backgroundImage:
                                "linear-gradient(135deg, hsl(25 85% 52%), hsl(45 85% 58%))",
                            }}
                          >
                            VIP Inner Circle
                          </span>
                        </h2>
                        <p className="text-muted-foreground dark:text-neutral-400 text-sm leading-relaxed">
                          Get your exclusive welcome discount plus early access
                          to sales, new drops, and members-only events.
                        </p>
                      </div>

                      <form onSubmit={handleSubscribe} className="space-y-3">
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                          <Input
                            type="email"
                            placeholder="your@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="pl-10 h-12 bg-muted dark:bg-neutral-900 border-border dark:border-neutral-700 rounded-xl text-sm focus-visible:ring-amber-400 focus-visible:border-amber-400"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full h-12 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
                          style={{
                            background:
                              "linear-gradient(135deg, hsl(25 85% 52%), hsl(35 90% 55%), hsl(45 85% 58%))",
                            boxShadow: "0 4px 20px hsl(25 85% 52% / 0.35)",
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

                      <div className="mt-4 flex items-center justify-between">
                        <button
                          onClick={handleClose}
                          className="text-xs text-muted-foreground hover:text-muted-foreground dark:hover:text-neutral-300 transition-colors hover:underline underline-offset-2"
                        >
                          No thanks
                        </button>
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Lock className="w-3 h-3" />
                          <span className="text-xs">
                            No spam, unsubscribe anytime
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        type: "spring",
                        damping: 22,
                        stiffness: 280,
                      }}
                      className="flex flex-col items-center text-center py-4"
                    >
                      <div className="relative mb-5">
                        <div
                          className="w-20 h-20 rounded-full flex items-center justify-center"
                          style={{
                            background:
                              "linear-gradient(135deg, hsl(25 85% 52% / 0.12), hsl(45 85% 58% / 0.12))",
                          }}
                        >
                          <CheckCircle2 className="w-10 h-10 text-orange-500" />
                        </div>
                        <motion.div
                          initial={{ scale: 0.8, opacity: 0.6 }}
                          animate={{ scale: 1.5, opacity: 0 }}
                          transition={{
                            duration: 1,
                            repeat: 2,
                            repeatDelay: 0.3,
                          }}
                          className="absolute inset-0 rounded-full border-2 border-orange-400"
                        />
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-xs font-bold mb-4">
                        <Crown className="w-3 h-3" />
                        YOU'RE IN THE VIP CLUB
                      </div>

                      <h3 className="text-2xl font-extrabold text-foreground dark:text-white mb-2">
                        Welcome to {settings.store_name}! 🎉
                      </h3>
                      <p className="text-muted-foreground dark:text-neutral-400 text-sm leading-relaxed max-w-xs">
                        Your{" "}
                        <span className="font-bold text-orange-500">
                          15% discount code
                        </span>{" "}
                        is on its way to your inbox.
                      </p>

                      <div className="mt-6 w-full p-4 rounded-2xl bg-muted dark:bg-neutral-900 border border-border dark:border-neutral-800">
                        <p className="text-xs text-muted-foreground mb-1">
                          Your welcome code
                        </p>
                        <p className="font-mono font-black text-2xl text-foreground dark:text-white tracking-widest">
                          LUXE15
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
