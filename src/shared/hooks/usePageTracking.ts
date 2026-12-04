"use client";

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

type GtagFunction = (...args: unknown[]) => void; // must match analytics.ts global Window declaration

declare global {
  interface Window {
    gtag?: GtagFunction;
  }
}

export const usePageTracking = () => {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const search = searchParams?.toString();

  useEffect(() => {
    window.scrollTo(0, 0);

    if (typeof window.gtag === 'function') {
      window.gtag('config', 'G-8ET9035WN0', {
        page_path: search ? `${pathname}?${search}` : pathname,
      });
    }
  }, [pathname, search]);
};
