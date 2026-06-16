import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const scrollPositions = new Map<string, number>();

export const ScrollToTop = () => {
  const { pathname, key } = useLocation();
  const isBack = useRef(false);

  useEffect(() => {
    const handlePopState = () => {
      isBack.current = true;
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (isBack.current) {
      isBack.current = false;
      const saved = scrollPositions.get(key);
      if (saved !== undefined) {
        requestAnimationFrame(() => window.scrollTo(0, saved));
        return;
      }
    }
    scrollPositions.set(key, 0);
    window.scrollTo(0, 0);
  }, [pathname, key]);

  useEffect(() => {
    const handleScroll = () => {
      scrollPositions.set(key, window.scrollY);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [key]);

  return null;
};
