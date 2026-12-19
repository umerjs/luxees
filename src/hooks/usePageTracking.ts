import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

type GtagFunction = (...args: unknown[]) => void; // must match analytics.ts global Window declaration

declare global {
  interface Window {
    gtag?: GtagFunction;
  }
}

export const usePageTracking = () => {
  const location = useLocation();

  useEffect(() => {
    // Auto-scroll to top on route change
    window.scrollTo(0, 0);

    if (typeof window.gtag === 'function') {
      window.gtag('config', 'G-8ET9035WN0', {
        page_path: location.pathname + location.search,
      });
    }
  }, [location]);
};
