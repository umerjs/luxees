import { useState, useEffect } from "react";
import { Input } from "@/shared/ui/input";
import { toast } from "sonner";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/shared/lib/supabase/client";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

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
      toast.success("Subscribed. Check your inbox for the code.");
    } catch {
      toast.error("We couldn’t subscribe that address. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && handleClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={handleClose}
            className="fixed inset-0 z-[390] bg-[var(--color-overlay)]"
            aria-hidden
          />
          <div className="pointer-events-none fixed inset-0 z-[400] flex items-end justify-center p-4 sm:items-center">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="newsletter-title"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto relative w-full max-w-[34rem] rounded-[var(--radius-card)] border border-border bg-background p-8 sm:p-10"
            >
              <button
                type="button"
                onClick={handleClose}
                className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>

              {!isSuccess ? (
                <>
                  <p className="font-display text-[3.5rem] font-semibold leading-none text-primary">
                    15% off
                  </p>
                  <h2
                    id="newsletter-title"
                    className="mt-4 font-display text-[2rem] leading-[1.1] text-foreground"
                  >
                    Your first order, with the {settings.store_name} letter
                  </h2>
                  <p className="mt-3 text-[1.0625rem] text-muted-foreground">
                    Leave your email and we’ll send the code, then a short note
                    when new pieces arrive. Unsubscribe from any letter.
                  </p>

                  <form onSubmit={handleSubscribe} className="mt-8">
                    <label
                      htmlFor="newsletter-popup-email"
                      className="text-sm text-muted-foreground"
                    >
                      Email address
                    </label>
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                      <Input
                        id="newsletter-popup-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="h-12 flex-1"
                      />
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="h-12 shrink-0 rounded-md bg-primary px-6 text-[0.9375rem] font-semibold text-primary-foreground transition-colors duration-[var(--dur-short)] hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting ? "Sending" : "Send my code"}
                      </button>
                    </div>
                  </form>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 text-sm text-muted-foreground underline underline-offset-4 transition-colors duration-[var(--dur-short)] hover:text-foreground"
                  >
                    No thanks
                  </button>
                </>
              ) : (
                <div role="status">
                  <h2
                    id="newsletter-title"
                    className="font-display text-[2rem] leading-[1.1] text-foreground"
                  >
                    Welcome to {settings.store_name}
                  </h2>
                  <p className="mt-3 text-[1.0625rem] text-muted-foreground">
                    Your code is on its way to {email}. Use it at checkout:
                  </p>
                  <p className="mt-6 border-y border-border py-4 font-display text-[2.25rem] tracking-[0.02em] text-foreground">
                    LUXE15
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};
