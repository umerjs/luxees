import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogClose, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { localStorage, STORAGE_KEYS } from "@/lib/storage";
import { X, Mail, Sparkles, Gift, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const POPUP_DELAY = 5000; // 5 seconds
const POPUP_COOLDOWN = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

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

  useEffect(() => {
    const checkPopupStatus = () => {
      try {
        const popupData = localStorage.getItem(STORAGE_KEYS.POPUP_SHOWN);
        
        if (!popupData) {
          // First time visitor
          schedulePopup();
          return;
        }

        const parsedData = JSON.parse(popupData);
        const lastShown = parsedData.timestamp;
        const isSubscribed = parsedData.subscribed;

        // Don't show if user is subscribed
        if (isSubscribed) {
          return;
        }

        // Check if cooldown period has passed
        const now = Date.now();
        if (now - lastShown > POPUP_COOLDOWN) {
          schedulePopup();
        }
      } catch (error) {
        console.error("Error checking popup status:", error);
        // On error, schedule popup for new visitors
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

    const cleanup = checkPopupStatus();
    return cleanup;
  }, []);

  const updatePopupShown = useCallback((subscribed: boolean) => {
    try {
      const data = {
        timestamp: Date.now(),
        subscribed,
      };
      localStorage.setItem(STORAGE_KEYS.POPUP_SHOWN, JSON.stringify(data));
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
      "gmail.co": "gmail.com",
      "yahooo.com": "yahoo.com",
      "yaho.com": "yahoo.com",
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

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    if (emailError) {
      setEmailError("");
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateEmail(email)) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      const { data, error } = await supabase.functions.invoke<NewsletterResponse>(
        'newsletter-subscribe',
        {
          body: { email: email.trim().toLowerCase() }
        }
      );

      if (error) {
        // Handle Supabase function invocation errors
        console.error("Newsletter subscription error:", error);
        
        if (error.message.includes("rate limit") || error.message.includes("429")) {
          toast.error("Too many attempts. Please try again in an hour.");
        } else {
          toast.error("Failed to subscribe. Please try again later.");
        }
        return;
      }

      if (data?.error) {
        // Handle application-level errors from the function
        console.error("Newsletter subscription error:", data.error);
        
        if (data.error.includes("rate limit") || data.error.includes("Too many")) {
          toast.error("Too many subscription attempts. Please try again later.");
        } else if (data.error.includes("Disposable email")) {
          toast.error("Please use a permanent email address.");
        } else if (data.error.includes("typos")) {
          toast.error(data.error);
        } else {
          toast.error(data.error);
        }
        return;
      }

      // Success
      const successMessage = data?.message || "Thank you for subscribing!";
      toast.success(successMessage);
      
      // Mark as subscribed and close popup
      updatePopupShown(true);
      setIsOpen(false);
      setEmail("");
      
    } catch (error) {
      console.error("Unexpected newsletter subscription error:", error);
      toast.error("An unexpected error occurred. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setEmail("");
    setEmailError("");
  }, []);

  // Prevent closing on backdrop click or escape key
  const handleOpenChange = (open: boolean) => {
    // Only allow closing through explicit close button
    // Don't update state on backdrop click
    if (!open) {
      return;
    }
    setIsOpen(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent 
        className="max-w-lg p-0 overflow-hidden border-0 shadow-2xl bg-transparent"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogTitle className="sr-only">Newsletter Subscription</DialogTitle>
        <DialogDescription className="sr-only">Subscribe to get 10% off your first order</DialogDescription>
        
        <div className="relative">
          {/* Close button */}
          <DialogClose 
            onClick={handleClose}
            className="absolute right-4 top-4 z-20 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 opacity-80 hover:opacity-100 hover:bg-background transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogClose>

          {/* Main container with gradient background */}
          <div className="relative bg-gradient-to-br from-primary via-primary/90 to-accent rounded-2xl overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent/20 rounded-full blur-3xl" />
              
              {/* Floating sparkles */}
              <motion.div
                animate={{ y: [-10, 10, -10], rotate: [0, 180, 360] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-8 left-12"
              >
                <Sparkles className="h-6 w-6 text-white/30" />
              </motion.div>
              <motion.div
                animate={{ y: [10, -10, 10], rotate: [360, 180, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute top-20 right-16"
              >
                <Sparkles className="h-4 w-4 text-white/20" />
              </motion.div>
              <motion.div
                animate={{ y: [-5, 15, -5], x: [-5, 5, -5] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }}
                className="absolute bottom-32 left-8"
              >
                <Gift className="h-5 w-5 text-white/20" />
              </motion.div>
            </div>

            {/* Content */}
            <div className="relative z-10 p-8 md:p-10 text-center space-y-6">
              {/* Icon badge */}
              <motion.div 
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
                className="inline-flex items-center justify-center"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-white/20 rounded-full blur-xl scale-150" />
                  <div className="relative p-4 bg-white/20 backdrop-blur-sm rounded-2xl border border-white/30 shadow-lg">
                    <Mail className="h-8 w-8 text-white" />
                  </div>
                </div>
              </motion.div>

              {/* Discount badge */}
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full border border-white/30"
              >
                <Gift className="h-4 w-4 text-white" />
                <span className="text-sm font-semibold text-white">EXCLUSIVE OFFER</span>
              </motion.div>

              {/* Heading */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="space-y-3"
              >
                <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                  Get <span className="text-5xl md:text-6xl font-black">10%</span> Off
                </h2>
                <p className="text-lg text-white/90 font-medium">
                  Your First Order
                </p>
                <p className="text-white/70 text-sm max-w-xs mx-auto">
                  Join our newsletter for exclusive deals, style tips, and early access to new arrivals.
                </p>
              </motion.div>

              {/* Form */}
              <motion.form 
                onSubmit={handleSubscribe} 
                className="space-y-4 pt-2"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                noValidate
              >
                <div className="space-y-2">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={handleEmailChange}
                      disabled={isSubmitting}
                      className={`pl-12 pr-4 h-14 bg-white border-0 rounded-xl text-foreground placeholder:text-muted-foreground shadow-lg focus-visible:ring-2 focus-visible:ring-white/50 ${emailError ? "ring-2 ring-destructive" : ""}`}
                      aria-label="Email address"
                      aria-invalid={!!emailError}
                      aria-describedby={emailError ? "email-error" : undefined}
                      autoComplete="email"
                    />
                  </div>
                  <AnimatePresence>
                    {emailError && (
                      <motion.p 
                        id="email-error" 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="text-sm text-white bg-destructive/80 backdrop-blur-sm px-3 py-1.5 rounded-lg inline-block"
                        role="alert"
                      >
                        {emailError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full h-14 bg-foreground text-background hover:bg-foreground/90 rounded-xl font-semibold text-lg shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] group"
                  disabled={isSubmitting || !email.trim()}
                  aria-label={isSubmitting ? "Subscribing to newsletter" : "Subscribe to newsletter"}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg 
                        className="animate-spin h-5 w-5" 
                        xmlns="http://www.w3.org/2000/svg" 
                        fill="none" 
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle 
                          className="opacity-25" 
                          cx="12" 
                          cy="12" 
                          r="10" 
                          stroke="currentColor" 
                          strokeWidth="4"
                        />
                        <path 
                          className="opacity-75" 
                          fill="currentColor" 
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Subscribing...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      Claim My 10% Off
                      <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  )}
                </Button>
              </motion.form>

              {/* Footer */}
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-xs text-white/60 pt-2"
              >
                No spam, unsubscribe anytime. By subscribing, you agree to our privacy policy.
              </motion.p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
