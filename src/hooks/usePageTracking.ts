import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GtagFunction = (...args: any[]) => void;

declare global {
  interface Window {
    gtag?: GtagFunction;
  }
}

export const usePageTracking = () => {
  const location = useLocation();

  useEffect(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('config', 'G-8ET9035WN0', {
        page_path: location.pathname + location.search,
      });
    }
  }, [location]);
};
