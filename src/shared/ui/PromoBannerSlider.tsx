"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import type { Database } from "@/shared/lib/supabase/types";
import { formatCurrency } from "@/shared/lib/utils";
import { logger } from "@/shared/lib/logger";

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

const defaultPromos: PromoBanner[] = [
  {
    id: "1",
    title: "The Archive Sale",
    subtitle: "Selected pieces at reduced prices",
    cta_text: "Shop the sale",
    cta_link: "/sale",
    bg_gradient: "",
    icon_type: "sparkles",
    badge: "PRIVATE",
  },
  {
    id: "2",
    title: "The new season is in",
    subtitle: "Fresh arrivals for men and women",
    cta_text: "See new arrivals",
    cta_link: "/new-arrivals",
    bg_gradient: "",
    icon_type: "tag",
    badge: "NEW",
  },
  {
    id: "3",
    title: "Free delivery",
    subtitle: `On orders over ${formatCurrency(5000)}`,
    cta_text: "Delivery details",
    cta_link: "/shipping",
    bg_gradient: "",
    icon_type: "gift",
    badge: null,
  },
];

type SaleBannerRow = Database["public"]["Tables"]["sale_banners"]["Row"];

// Map DB rows to the component's strict PromoBanner shape, falling back to
// safe defaults for the nullable columns.
const toPromoBanner = (banner: SaleBannerRow): PromoBanner => ({
  id: banner.id,
  title: banner.title,
  subtitle: banner.subtitle,
  cta_text: banner.cta_text ?? "Shop Now",
  cta_link: banner.cta_link ?? "/sale",
  bg_gradient: banner.bg_gradient ?? "",
  badge: banner.badge,
  icon_type: banner.icon_type ?? "sparkles",
});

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
          .from("sale_settings")
          .select("sale_navbar_visible")
          .limit(1)
          .single();

        if (settingsData) {
          setIsVisible(settingsData.sale_navbar_visible ?? false);
        }

        const { data: bannersData } = await supabase
          .from("sale_banners")
          .select("*")
          .eq("active", true)
          .order("position", { ascending: true });

        if (bannersData && bannersData.length > 0) {
          setPromos(bannersData.map(toPromoBanner));
        }
      } catch (error) {
        logger.error("Error fetching promo data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    const settingsChannel = supabase
      .channel("sale-settings-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sale_settings" },
        (payload) => {
          if (payload.new && "sale_navbar_visible" in payload.new) {
            setIsVisible(payload.new.sale_navbar_visible as boolean);
          }
        },
      )
      .subscribe();

    const bannersChannel = supabase
      .channel("sale-banners-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sale_banners" },
        () => {
          supabase
            .from("sale_banners")
            .select("*")
            .eq("active", true)
            .order("position", { ascending: true })
            .then(({ data }) => {
              if (data && data.length > 0) {
                setPromos(data.map(toPromoBanner));
              }
            });
        },
      )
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

  // DB rows may still carry a bg_gradient; the bar stays on brand tokens so
  // every promotion reads as part of the store, not an ad slot.
  return (
    <div
      className="relative border-b border-border bg-[var(--color-signal-wash)] text-foreground"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Store announcements"
    >
      <div className="mx-auto flex min-h-11 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-16">
        {promos.length > 1 && (
          <button
            type="button"
            onClick={prevSlide}
            className="hidden h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground sm:inline-flex"
            aria-label="Previous announcement"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={currentPromo.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            aria-live="polite"
            className="flex-1 py-2.5 text-center text-sm"
          >
            <span className="font-medium">{currentPromo.title}</span>
            {currentPromo.subtitle && (
              <span className="text-muted-foreground">
                {". "}
                {currentPromo.subtitle}
              </span>
            )}{" "}
            <Link
              href={currentPromo.cta_link}
              className="ml-1 whitespace-nowrap underline decoration-primary underline-offset-4 transition-colors duration-[var(--dur-short)] hover:text-primary"
            >
              {currentPromo.cta_text}
            </Link>
          </motion.p>
        </AnimatePresence>

        {promos.length > 1 && (
          <button
            type="button"
            onClick={nextSlide}
            className="hidden h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground sm:inline-flex"
            aria-label="Next announcement"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
