"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { supabase } from "@/shared/lib/supabase/client";
import { X, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";

const AD_POPUP_DELAY = 3000;

interface Advertisement {
  id: string;
  title: string;
  image_url: string;
  link_url: string | null;
  display_frequency: string | null;
}

export const AdvertisementPopup = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [ad, setAd] = useState<Advertisement | null>(null);
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const fetchAndShowAd = async () => {
      try {
        const now = new Date().toISOString();

        const { data, error } = await supabase
          .from("advertisements")
          .select("id, title, image_url, link_url, display_frequency")
          .eq("active", true)
          .or(`start_date.is.null,start_date.lte.${now}`)
          .or(`end_date.is.null,end_date.gte.${now}`)
          .order("priority", { ascending: false })
          .limit(1);

        if (error || !data || data.length === 0) return;

        const advertisement = data[0];
        const storageKey = `ad_shown_${advertisement.id}`;
        const lastShown = sessionStorage.getItem(storageKey);
        const lastShownDaily = localStorage.getItem(`${storageKey}_daily`);
        const today = new Date().toDateString();

        if (
          advertisement.display_frequency === "once_per_session" &&
          lastShown
        ) {
          return;
        }
        if (
          advertisement.display_frequency === "once_per_day" &&
          lastShownDaily === today
        ) {
          return;
        }

        timer = setTimeout(() => {
          setAd(advertisement);
          setIsOpen(true);
          sessionStorage.setItem(storageKey, "true");
          localStorage.setItem(`${storageKey}_daily`, today);
        }, AD_POPUP_DELAY);
      } catch (err) {
        // Silently fail — ads are non-critical
      }
    };

    fetchAndShowAd();
    return () => clearTimeout(timer);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleClick = () => {
    if (ad?.link_url) {
      if (ad.link_url.startsWith("http")) {
        window.open(ad.link_url, "_blank", "noopener,noreferrer");
      } else {
        router.push(ad.link_url);
      }
    }
    handleClose();
  };

  if (!ad) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden border border-border rounded-2xl shadow-2xl bg-card gap-0">
        <DialogTitle className="sr-only">{ad.title}</DialogTitle>
        <DialogDescription className="sr-only">
          Advertisement: {ad.title}
        </DialogDescription>

        <div className="relative">
          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute right-3 top-3 z-20 p-1.5 rounded-full bg-background/80 backdrop-blur-sm border border-border shadow-md hover:bg-background transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Close advertisement"
          >
            <X className="h-4 w-4 text-foreground" />
          </button>

          {/* Ad image */}
          <button
            onClick={handleClick}
            className="block w-full cursor-pointer group"
            type="button"
          >
            <img
              src={ad.image_url}
              alt={ad.title}
              className="w-full h-auto max-h-[60vh] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              loading="lazy"
              decoding="async"
            />

            {/* Hover overlay */}
            {ad.link_url && (
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center pointer-events-none">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm"
                    className="gap-1.5 bg-background/90 text-foreground hover:bg-background shadow-lg pointer-events-none"
                    tabIndex={-1}
                  >
                    <ExternalLink className="h-4 w-4" />
                    View Now
                  </Button>
                </span>
              </div>
            )}
          </button>

          {/* Title bar */}
          <div className="bg-linear-to-t from-black/70 to-transparent absolute bottom-0 inset-x-0 px-4 pb-4 pt-10">
            <h3 className="text-white text-lg font-bold text-center drop-shadow-md">
              {ad.title}
            </h3>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
