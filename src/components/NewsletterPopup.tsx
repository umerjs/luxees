import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Mail, ArrowRight, CheckCircle2, Gift, X, Crown, Percent } from "lucide-react";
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
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 8000);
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
      setTimeout(handleClose, 2500);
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
          {/* Backdrop - click to dismiss */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
          />

          {/* Popup - bottom sheet on mobile, centered on desktop */}
          <motion.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 80 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed z-[61] inset-x-0 bottom-0 sm:bottom-auto sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:max-w-md sm:w-full"
          >
            <div className="relative bg-background border-t sm:border border-border/50 rounded-t-2xl sm:rounded-2xl shadow-2xl p-6 sm:p-8">
              {/* Close Button */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-muted/80 text-muted-foreground hover:text-foreground hover:bg-muted transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Close popup"
              >
                <X className="w-4 h-4" />
              </button>

              <AnimatePresence mode="wait">
                {!isSuccess ? (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center text-center"
                  >
                    {/* Icon */}
                    <div className="mb-4 relative">
                      <div className="w-16 h-16 bg-gradient-to-br from-primary/15 to-accent/15 rounded-2xl flex items-center justify-center border border-primary/15">
                        <Gift className="w-8 h-8 text-primary" />
                      </div>
                      <div className="absolute -top-1.5 -right-1.5 w-7 h-7 bg-accent rounded-full flex items-center justify-center shadow-md">
                        <Percent className="w-3.5 h-3.5 text-accent-foreground" />
                      </div>
                    </div>

                    {/* Badge */}
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-3">
                      <Crown className="w-3 h-3" />
                      EXCLUSIVE VIP OFFER
                    </div>

                    {/* Heading */}
                    <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 tracking-tight">
                      Unlock{" "}
                      <span className="text-primary">15% OFF</span>
                    </h2>
                    <p className="text-muted-foreground mb-6 text-sm max-w-[320px]">
                      Join our VIP list for exclusive access to new arrivals and your welcome discount.
                    </p>

                    {/* Form */}
                    <form onSubmit={handleSubscribe} className="w-full space-y-3">
                      <div className="relative">
                        <Input
                          type="email"
                          placeholder="Enter your email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-12 bg-muted/50 border-border rounded-xl pl-11 pr-4 focus:ring-2 focus:ring-primary/20 focus:border-primary text-base"
                          required
                        />
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground/50" />
                      </div>

                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full h-12 gradient-primary text-primary-foreground rounded-xl font-semibold text-sm shadow-lg group"
                      >
                        {isSubmitting ? (
                          <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            Claim My Discount
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        )}
                      </Button>
                    </form>

                    <button
                      onClick={handleClose}
                      className="mt-4 text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors min-h-[44px] flex items-center"
                    >
                      No thanks, I'll pay full price
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center text-center py-4"
                  >
                    <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4 border border-green-500/20">
                      <CheckCircle2 className="w-8 h-8 text-green-500" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground mb-1">Welcome to the Club!</h3>
                    <p className="text-sm text-muted-foreground">
                      Check your inbox for your <span className="text-primary font-semibold">15% OFF</span> code.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
