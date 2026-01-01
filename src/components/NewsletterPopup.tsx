import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { localStorage, STORAGE_KEYS } from "@/lib/storage";
import { X } from "lucide-react";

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
        className="max-w-md p-0 overflow-hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className="relative">
          {/* Close button */}
          <DialogClose 
            onClick={handleClose}
            className="absolute right-4 top-4 z-10 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
          >
            <X className="h-5 w-5" />
            <span className="sr-only">Close</span>
          </DialogClose>

          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5" />
          
          <div className="relative p-8 text-center space-y-4">
            <div className="inline-block p-3 bg-primary/10 rounded-full mb-2">
              <svg
                className="h-8 w-8 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-2">
                Get 10% Off Your First Order!
              </h2>
              <p className="text-muted-foreground">
                Subscribe to our newsletter and receive exclusive deals, style tips, and new arrivals.
              </p>
            </div>

            <form onSubmit={handleSubscribe} className="space-y-3" noValidate>
              <div className="space-y-1">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={handleEmailChange}
                  disabled={isSubmitting}
                  className={`text-center ${emailError ? "border-destructive" : ""}`}
                  aria-label="Email address"
                  aria-invalid={!!emailError}
                  aria-describedby={emailError ? "email-error" : undefined}
                  autoComplete="email"
                />
                {emailError && (
                  <p 
                    id="email-error" 
                    className="text-xs text-destructive text-center"
                    role="alert"
                  >
                    {emailError}
                  </p>
                )}
              </div>
              
              <Button 
                type="submit" 
                className="w-full gradient-primary btn-glow"
                disabled={isSubmitting || !email.trim()}
                aria-label={isSubmitting ? "Subscribing to newsletter" : "Subscribe to newsletter"}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg 
                      className="animate-spin h-4 w-4" 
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
                  "Subscribe Now"
                )}
              </Button>
            </form>

            <p className="text-xs text-muted-foreground">
              No spam, unsubscribe anytime. By subscribing, you agree to our privacy policy.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
