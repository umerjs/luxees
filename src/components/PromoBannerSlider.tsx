import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Zap, Gift, Percent, Clock, Sparkles, Tag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/lib/utils";

interface PromoBanner {
  id: string;
  title: string;
  subtitle: string | null;
  cta_text: string;
  cta_link: string;
  bg_gradient: string;
  badge: string | null;
  icon_type: string;
}

interface SaleSettings {
  sale_navbar_visible: boolean;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  zap: Zap,
  gift: Gift,
  percent: Percent,
  clock: Clock,
  sparkles: Sparkles,
  tag: Tag,
};

// Upgraded to luxury palettes instead of generic bright neon
const defaultPromos: PromoBanner[] = [
  {
    id: "1",
    title: "The Archive Sale",
    subtitle: "Curated selections up to 50% off",
    cta_text: "Shop the Archive",
    cta_link: "/sale",
    bg_gradient: "from-[#292524] via-[#1c1917] to-[#0c0a09]", // Obsidian Mode
    icon_type: "sparkles",
    badge: "PRIVATE"
  },
  {
    id: "2",
    title: "SS26 Collection",
    subtitle: "The new uniform has arrived",
    cta_text: "Explore Now",
    cta_link: "/new-arrivals",
    bg_gradient: "from-[#431407] via-[#2d0d04] to-[#1a0702]", // Deep Espresso
    icon_type: "tag",
    badge: "NEW"
  },
  {
    id: "3",
    title: "Complimentary Shipping",
    subtitle: `On all orders over ${formatCurrency(5000)} globally`,
    cta_text: "View Details",
    cta_link: "/shipping",
    bg_gradient: "from-[#78350f] via-[#451a03] to-[#290f02]", // Amber Gold
    icon_type: "gift",
    badge: null
  }
];

export const PromoBannerSlider = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [promos, setPromos] = useState<PromoBanner[]>(defaultPromos);
  const [isVisible, setIsVisible] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: settingsData } = await supabase
          .from("sale_settings" as never)
          .select("sale_navbar_visible")
          .limit(1)
          .single();

        if (settingsData) {
          setIsVisible((settingsData as SaleSettings).sale_navbar_visible);
        }

        const { data: bannersData } = await supabase
          .from("sale_banners" as never)
          .select("*")
          .eq("active", true)
          .order("position", { ascending: true });

        if (bannersData && (bannersData as PromoBanner[]).length > 0) {
          setPromos(bannersData as PromoBanner[]);
        }
      } catch (error) {
        console.error("Error fetching promo data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    const settingsChannel = supabase
      .channel('sale-settings-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sale_settings' }, (payload) => {
        if (payload.new && 'sale_navbar_visible' in payload.new) {
          setIsVisible(payload.new.sale_navbar_visible as boolean);
        }
      })
      .subscribe();

    const bannersChannel = supabase
      .channel('sale-banners-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sale_banners' }, () => {
        supabase
          .from("sale_banners" as never)
          .select("*")
          .eq("active", true)
          .order("position", { ascending: true })
          .then(({ data }) => {
            if (data && (data as PromoBanner[]).length > 0) {
              setPromos(data as PromoBanner[]);
            }
          });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(settingsChannel);
      supabase.removeChannel(bannersChannel);
    };
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % promos.length);
  }, [promos.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + promos.length) % promos.length);
  }, [promos.length]);

  useEffect(() => {
    if (isPaused || promos.length <= 1) return;

    const interval = setInterval(nextSlide, 6000); // Slower, more elegant rotation
    return () => clearInterval(interval);
  }, [isPaused, nextSlide, promos.length]);

  useEffect(() => {
    if (currentIndex >= promos.length) {
      setCurrentIndex(0);
    }
  }, [promos.length, currentIndex]);

  if (!isVisible || loading || promos.length === 0) {
    return null;
  }

  const currentPromo = promos[currentIndex];
  // Map any known legacy generic neon gradients to the sleek new tones if pulling from DB
  let gradientClass = currentPromo.bg_gradient;
  if (gradientClass.includes("red-500")) {
    gradientClass = "from-[#431407] via-[#2d0d04] to-[#1a0702]";
  } else if (gradientClass.includes("emerald") || gradientClass.includes("teal")) {
    gradientClass = "from-[#292524] via-[#1c1917] to-[#0c0a09]";
  } else if (gradientClass.includes("amber-500 via-orange-400")) {
     gradientClass = "from-[#78350f] via-[#451a03] to-[#290f02]";
  }

  const IconComponent = iconMap[currentPromo.icon_type] || Zap;

  return (
    <div
      className="group/banner relative overflow-hidden font-sans border-b border-stone-800/80"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPromo.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className={`relative bg-gradient-to-r ${gradientClass} py-2.5 sm:py-3 transition-[filter] duration-500 group-hover/banner:brightness-125`}
        >
          {/* Subtle noise/shimmer overlay */}
          <div className="absolute inset-0 bg-black/10 mix-blend-overlay pointer-events-none" />

          {/* Animated diagonal grid (only visible on hover) */}
          <div
            className="absolute inset-0 opacity-0 group-hover/banner:opacity-30 transition-opacity duration-700 pointer-events-none"
            style={{
              backgroundImage:
                "linear-gradient(45deg, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(-45deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
              backgroundSize: "14px 14px",
            }}
          />

          {/* Soft radial glow that follows the center */}
          <div className="absolute inset-0 pointer-events-none opacity-0 group-hover/banner:opacity-100 transition-opacity duration-700"
            style={{
              background:
                "radial-gradient(600px circle at 50% 50%, rgba(255,255,255,0.12), transparent 60%)",
            }}
          />

          {/* Continuous shimmer sweep */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 pointer-events-none"
            animate={{ x: ["-200%", "200%"] }}
            transition={{ duration: 6, ease: "linear", repeat: Infinity }}
          />

          {/* Top + bottom hairlines that light up on hover */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover/banner:opacity-100 transition-opacity duration-500" />

          <div className="container mx-auto px-4 sm:px-6 relative z-10 flex items-center justify-between">
            {/* Left Button */}
            {promos.length > 1 ? (
              <button
                onClick={prevSlide}
                className="hidden sm:flex items-center justify-center w-7 h-7 rounded-sm border border-white/10 text-white/50 hover:text-white hover:border-white/60 hover:bg-white/10 hover:scale-110 active:scale-95 transition-all duration-200 outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                aria-label="Previous promotion"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            ) : <div className="hidden sm:block w-7" />}

            {/* Central Content */}
            <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4 text-center sm:text-left">
              <div className="flex items-center gap-2.5">
                {currentPromo.badge && (
                  <motion.span
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="relative px-1.5 py-[1px] text-[8px] sm:text-[9px] font-bold tracking-[0.2em] border border-white/50 text-white uppercase rounded-[2px] bg-white/10 backdrop-blur-sm shadow-[0_0_12px_rgba(255,255,255,0.15)] group-hover/banner:shadow-[0_0_20px_rgba(255,255,255,0.35)] group-hover/banner:border-white/80 transition-all duration-500"
                  >
                    <span className="absolute inset-0 rounded-[2px] bg-white/20 blur-sm opacity-0 group-hover/banner:opacity-100 transition-opacity duration-500" />
                    <span className="relative">{currentPromo.badge}</span>
                  </motion.span>
                )}

                <div className="flex items-center gap-1.5">
                  <IconComponent className="h-3 w-3 text-white/80 hidden sm:inline-block transition-transform duration-500 group-hover/banner:rotate-12 group-hover/banner:scale-125 group-hover/banner:text-white" />
                  <h3 className="text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-white/95 uppercase drop-shadow-[0_0_8px_rgba(255,255,255,0)] group-hover/banner:drop-shadow-[0_0_8px_rgba(255,255,255,0.5)] transition-all duration-500">
                    {currentPromo.title}
                  </h3>
                </div>
              </div>

              <span className="hidden sm:block text-white/30 text-xs transition-colors duration-500 group-hover/banner:text-white/60">|</span>

              <div className="flex items-center gap-3">
                <p className="text-[10px] sm:text-[11px] text-white/70 tracking-wide font-medium transition-colors duration-500 group-hover/banner:text-white/95">
                  {currentPromo.subtitle}
                </p>

                <Link
                  to={currentPromo.cta_link}
                  className="hidden sm:flex items-center gap-1 text-[10px] font-bold tracking-[0.15em] uppercase text-white group/cta"
                >
                  <span className="relative overflow-hidden pb-[1px]">
                    <span className="block transition-transform duration-300 group-hover/cta:-translate-y-full">
                      {currentPromo.cta_text}
                    </span>
                    <span className="absolute inset-0 block translate-y-full transition-transform duration-300 group-hover/cta:translate-y-0">
                      {currentPromo.cta_text}
                    </span>
                    <span className="absolute bottom-0 left-0 h-px w-full bg-white scale-x-0 origin-left group-hover/cta:scale-x-100 transition-transform duration-300" />
                  </span>
                  <ChevronRight className="w-3 h-3 transition-transform duration-300 group-hover/cta:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Right Button */}
            {promos.length > 1 ? (
              <button
                onClick={nextSlide}
                className="hidden sm:flex items-center justify-center w-7 h-7 rounded-sm border border-white/10 text-white/50 hover:text-white hover:border-white/60 hover:bg-white/10 hover:scale-110 active:scale-95 transition-all duration-200 outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                aria-label="Next promotion"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : <div className="hidden sm:block w-7" />}
          </div>

          {/* Elegant Progress Line */}
          {!isPaused && promos.length > 1 && (
            <motion.div
              className="absolute bottom-0 left-0 h-[1px] bg-white/30"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 6, ease: "linear" }}
              key={`timer-${currentIndex}`}
            />
          )}

          {/* Mobile CTA (rendered below the text for better spacing) */}
          <div className="sm:hidden mt-1.5 flex justify-center w-full relative z-10">
            <Link 
              to={currentPromo.cta_link}
              className="flex items-center gap-1 text-[9px] font-bold tracking-[0.15em] uppercase text-white/90 border-b border-white/30 pb-[1px] active:border-white transition-colors"
            >
              {currentPromo.cta_text}
              <ChevronRight className="w-2.5 h-2.5" />
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};