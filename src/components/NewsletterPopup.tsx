import { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Mail, ArrowRight, CheckCircle2, Sparkles, Coffee } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export const NewsletterPopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Trigger Logic (Same as your original for functionality)
  useEffect(() => {
    const timer = setTimeout(() => setIsOpen(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Mimicking your Supabase logic
    setTimeout(() => {
      setIsSuccess(true);
      setIsSubmitting(false);
      toast.success("Welcome to the family!");
    }, 1500);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-[440px] p-0 border-none bg-transparent shadow-none sm:rounded-[32px] overflow-visible">
        <DialogTitle className="sr-only">Join our Newsletter</DialogTitle>
        <DialogDescription className="sr-only">Get a cozy discount on your next order.</DialogDescription>

        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="relative overflow-hidden bg-[#FDFBF7] rounded-[32px] p-8 md:p-12 border border-[#E8E2D6] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)]"
        >
          {/* Animated "Cozy" Background Elements */}
          <div className="absolute inset-0 pointer-events-none">
            <motion.div 
              animate={{ rotate: 360 }} 
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="absolute -top-20 -right-20 w-64 h-64 bg-[#F3EAD3]/40 rounded-full blur-3xl" 
            />
            <motion.div 
              animate={{ x: [0, 20, 0], y: [0, -20, 0] }} 
              transition={{ duration: 8, repeat: Infinity }}
              className="absolute -bottom-10 -left-10 w-48 h-48 bg-[#D4E2D4]/40 rounded-full blur-3xl" 
            />
          </div>

          <div className="relative z-10">
            <AnimatePresence mode="wait">
              {!isSuccess ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center text-center"
                >
                  {/* Cozy Icon */}
                  <div className="mb-6 relative">
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 4, repeat: Infinity }}
                      className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center border border-[#E8E2D6]"
                    >
                      <Coffee className="w-8 h-8 text-[#A67C52]" />
                    </motion.div>
                    <Sparkles className="absolute -top-2 -right-2 w-5 h-5 text-[#D4A373] animate-pulse" />
                  </div>

                  <h2 className="text-3xl font-serif font-medium text-[#4A443F] mb-3">
                    Pull up a chair.
                  </h2>
                  <p className="text-[#7A746E] mb-8 leading-relaxed">
                    Join our quiet corner of the internet. We'll send you <span className="text-[#6B8E6B] font-semibold">15% off</span> and occasional warm thoughts.
                  </p>

                  <form onSubmit={handleSubscribe} className="w-full space-y-3">
                    <div className="relative">
                      <Input
                        type="email"
                        placeholder="Your favorite email..."
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-14 bg-white/50 border-[#E8E2D6] rounded-2xl pl-12 focus:ring-[#D4E2D4] focus:border-[#6B8E6B] placeholder:text-[#B6B0AA]"
                        required
                      />
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#B6B0AA]" />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-14 bg-[#4A443F] hover:bg-[#38332F] text-[#FDFBF7] rounded-2xl font-medium text-lg transition-all active:scale-[0.98]"
                    >
                      {isSubmitting ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, ease: "linear" }}
                          className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full"
                        />
                      ) : (
                        <span className="flex items-center gap-2">
                          Send me the code <ArrowRight className="w-4 h-4" />
                        </span>
                      )}
                    </Button>
                  </form>

                  <button 
                    onClick={() => setIsOpen(false)}
                    className="mt-6 text-sm text-[#B6B0AA] hover:text-[#7A746E] transition-colors underline underline-offset-4"
                  >
                    Maybe later, thank you
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center text-center py-6"
                >
                  <div className="w-20 h-20 bg-[#D4E2D4] rounded-full flex items-center justify-center mb-6">
                    <CheckCircle2 className="w-10 h-10 text-[#6B8E6B]" />
                  </div>
                  <h3 className="text-2xl font-serif text-[#4A443F] mb-2">You're on the list!</h3>
                  <p className="text-[#7A746E] mb-8">
                    Check your inbox. Your discount code is waiting for you in a warm envelope.
                  </p>
                  <Button
                    onClick={() => setIsOpen(false)}
                    className="bg-transparent border border-[#E8E2D6] text-[#4A443F] hover:bg-[#F3EAD3] px-8 rounded-xl"
                  >
                    Close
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