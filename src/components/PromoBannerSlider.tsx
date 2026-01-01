import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Zap, Gift, Percent, Clock, Sparkles } from "lucide-react";
import { Button } from "./ui/button";

interface PromoBanner {
  id: number;
  title: string;
  subtitle: string;
  cta: string;
  link: string;
  bgGradient: string;
  icon: React.ReactNode;
  badge?: string;
}

const promos: PromoBanner[] = [
  {
    id: 1,
    title: "Flash Sale",
    subtitle: "Up to 50% OFF — Limited Time Only!",
    cta: "Shop Now",
    link: "/sale",
    bgGradient: "from-red-500 via-orange-500 to-amber-500",
    icon: <Zap className="h-6 w-6" />,
    badge: "HOT"
  },
  {
    id: 2,
    title: "Black Friday Deals",
    subtitle: "Biggest discounts of the year — Up to 70% OFF",
    cta: "Explore Deals",
    link: "/sale",
    bgGradient: "from-slate-900 via-slate-800 to-slate-700",
    icon: <Gift className="h-6 w-6" />,
    badge: "LIMITED"
  },
  {
    id: 3,
    title: "New Season Collection",
    subtitle: "Fresh styles just dropped — Be the first to shop",
    cta: "Discover Now",
    link: "/new-arrivals",
    bgGradient: "from-pink-500 via-purple-500 to-indigo-500",
    icon: <Sparkles className="h-6 w-6" />,
    badge: "NEW"
  },
  {
    id: 4,
    title: "Free Shipping",
    subtitle: "On all orders over PKR 5,000 — No code needed",
    cta: "Start Shopping",
    link: "/products",
    bgGradient: "from-emerald-500 via-teal-500 to-cyan-500",
    icon: <Percent className="h-6 w-6" />
  }
];

export const PromoBannerSlider = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % promos.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + promos.length) % promos.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide]);

  const currentPromo = promos[currentIndex];

  return (
    <div 
      className="relative overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPromo.id}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.4 }}
          className={`relative bg-gradient-to-r ${currentPromo.bgGradient} py-3 sm:py-4`}
        >
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,white_1px,transparent_1px)] bg-[length:20px_20px]" />
          </div>

          <div className="container mx-auto px-4 relative z-10">
            <div className="flex items-center justify-between gap-4">
              {/* Left Arrow - Hidden on mobile */}
              <button
                onClick={prevSlide}
                className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors text-white"
                aria-label="Previous promotion"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              {/* Content */}
              <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6 text-center sm:text-left">
                {/* Icon & Badge */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white/20 text-white">
                    {currentPromo.icon}
                  </div>
                  {currentPromo.badge && (
                    <span className="px-2 py-0.5 text-xs font-bold bg-white text-slate-900 rounded-full animate-pulse">
                      {currentPromo.badge}
                    </span>
                  )}
                </div>

                {/* Text */}
                <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3">
                  <h3 className="text-sm sm:text-base md:text-lg font-bold text-white whitespace-nowrap">
                    {currentPromo.title}
                  </h3>
                  <span className="hidden sm:block text-white/60">|</span>
                  <p className="text-xs sm:text-sm text-white/90 line-clamp-1">
                    {currentPromo.subtitle}
                  </p>
                </div>

                {/* CTA Button */}
                <Link to={currentPromo.link}>
                  <Button
                    size="sm"
                    className="bg-white text-slate-900 hover:bg-white/90 font-semibold shadow-md hover:shadow-lg transition-all text-xs sm:text-sm px-4 py-1.5 rounded-full group"
                  >
                    {currentPromo.cta}
                    <ChevronRight className="ml-1 h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </Link>
              </div>

              {/* Right Arrow - Hidden on mobile */}
              <button
                onClick={nextSlide}
                className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors text-white"
                aria-label="Next promotion"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Dots indicator */}
            <div className="flex items-center justify-center gap-1.5 mt-2 sm:mt-3">
              {promos.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className={`transition-all duration-300 rounded-full ${
                    index === currentIndex
                      ? "w-6 h-1.5 bg-white"
                      : "w-1.5 h-1.5 bg-white/40 hover:bg-white/60"
                  }`}
                  aria-label={`Go to promotion ${index + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Timer indicator */}
          {!isPaused && (
            <motion.div
              className="absolute bottom-0 left-0 h-0.5 bg-white/50"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 5, ease: "linear" }}
              key={`timer-${currentIndex}`}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};