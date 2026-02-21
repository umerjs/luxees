import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Mail, ArrowRight, CheckCircle2, Sparkles, Gift, X, Star, Crown, Percent } from "lucide-react";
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
        localStorage.setItem("newsletter-popup-seen", "true");
      }, 5000);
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
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-[520px] p-0 border-none bg-transparent shadow-none sm:rounded-3xl overflow-visible">
        <DialogTitle className="sr-only">Join {settings.store_name} Newsletter</DialogTitle>
        <DialogDescription className="sr-only">Get an exclusive 15% discount on your next order.</DialogDescription>

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative overflow-hidden rounded-3xl"
        >
          {/* Premium Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/5" />

          {/* Animated Glow Effects */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <motion.div
              animate={{
                rotate: [0, 360],
                scale: [1, 1.2, 1],
              }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute -top-32 -right-32 w-96 h-96 bg-gradient-to-br from-primary/20 via-accent/10 to-transparent rounded-full blur-3xl"
            />
            <motion.div
              animate={{
                x: [0, 50, 0],
                y: [0, -30, 0],
              }}
              transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -bottom-24 -left-24 w-72 h-72 bg-gradient-to-tr from-accent/15 to-primary/10 rounded-full blur-3xl"
            />
          </div>

          {/* Floating Decorative Elements */}
          <div className="absolute inset-0 pointer-events-none">
            <motion.div
              animate={{ y: [-10, 10, -10], rotate: [0, 10, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-8 left-8"
            >
              <Star className="w-4 h-4 text-primary/30" fill="currentColor" />
            </motion.div>
            <motion.div
              animate={{ y: [10, -10, 10], rotate: [0, -15, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute top-16 right-16"
            >
              <Sparkles className="w-5 h-5 text-accent/40" />
            </motion.div>
            <motion.div
              animate={{ y: [-5, 15, -5] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }}
              className="absolute bottom-24 left-12"
            >
              <Star className="w-3 h-3 text-primary/20" fill="currentColor" />
            </motion.div>
          </div>

          {/* Close Button */}
          <button
            onClick={handleClose}
            className="absolute top-5 right-5 z-20 p-2.5 rounded-full bg-muted/80 backdrop-blur-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-200 group"
          >
            <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
          </button>

          {/* Content */}
          <div className="relative z-10 p-8 md:p-10 border border-border/50 rounded-3xl bg-background/80 backdrop-blur-xl shadow-2xl">
            <AnimatePresence mode="wait">
              {!isSuccess ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex flex-col items-center text-center"
                >
                  {/* Icon */}
                  <div className="mb-6 relative">
                    <motion.div
                      animate={{
                        y: [0, -8, 0],
                        rotateZ: [0, 2, -2, 0]
                      }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                      className="relative"
                    >
                      <div className="w-20 h-20 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl flex items-center justify-center border border-primary/20 shadow-lg">
                        <Gift className="w-10 h-10 text-primary" />
                      </div>
                      <motion.div
                        animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute -top-2 -right-2 w-8 h-8 bg-accent rounded-full flex items-center justify-center shadow-lg"
                      >
                        <Percent className="w-4 h-4 text-accent-foreground" />
                      </motion.div>
                    </motion.div>
                  </div>

                  {/* Badge */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4"
                  >
                    <Crown className="w-3 h-3" />
                    EXCLUSIVE VIP OFFER
                  </motion.div>

                  {/* Heading */}
                  <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3 tracking-tight leading-tight">
                    Unlock{" "}
                    <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                      15% OFF
                    </span>
                  </h2>
                  <p className="text-muted-foreground mb-8 leading-relaxed max-w-[340px] text-sm md:text-base">
                    Join our VIP list for exclusive access to new arrivals, members-only sales, and your welcome discount.
                  </p>

                  {/* Form */}
                  <form onSubmit={handleSubscribe} className="w-full space-y-4">
                    <div className="relative group">
                      <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 rounded-xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
                      <div className="relative">
                        <Input
                          type="email"
                          placeholder="Enter your email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-14 bg-muted/50 border-border rounded-xl pl-12 pr-4 focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-muted-foreground/60 transition-all text-base"
                          required
                        />
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/50 group-focus-within:text-primary transition-colors" />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-14 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-primary-foreground rounded-xl font-semibold text-base shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-300 active:scale-[0.98] group"
                    >
                      {isSubmitting ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                          className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                        />
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          Claim My Discount
                          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </span>
                      )}
                    </Button>
                  </form>

                  {/* Dismiss Link */}
                  <button
                    onClick={handleClose}
                    className="mt-6 text-xs text-muted-foreground/70 hover:text-muted-foreground transition-colors"
                  >
                    No thanks, I'll pay full price
                  </button>

                  {/* Trust Text */}
                  <p className="mt-4 text-[10px] text-muted-foreground/50 flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-green-500" />
                    Unsubscribe anytime. No spam, ever.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center text-center py-6"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", damping: 12, stiffness: 200 }}
                    className="w-24 h-24 bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-full flex items-center justify-center mb-6 border border-green-500/20"
                  >
                    <CheckCircle2 className="w-12 h-12 text-green-500" />
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <h3 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Welcome to the Club!</h3>
                    <p className="text-muted-foreground mb-8 max-w-[300px]">
                      Check your inbox for your exclusive <span className="text-primary font-semibold">15% OFF</span> code.
                    </p>
                  </motion.div>

                  <Button
                    onClick={handleClose}
                    className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-primary-foreground rounded-xl font-semibold shadow-lg"
                  >
                    Start Shopping
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};
