"use client";

import { useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";

const routePreloadMap: Record<string, string[]> = {
  "/": ["/products", "/new-arrivals", "/sale"],
  "/products": ["/cart", "/wishlist"],
  "/new-arrivals": ["/products", "/cart"],
  "/sale": ["/products", "/cart"],
  "/cart": ["/checkout", "/auth"],
  "/auth": ["/products", "/profile"],
  "/checkout": ["/auth"],
  "/search": ["/products"],
};

const preloadedRoutes = new Set<string>();

export const useRoutePreload = () => {
  const pathname = usePathname() || "/";
  const router = useRouter();

  const preloadRoute = useCallback(
    (route: string) => {
      if (preloadedRoutes.has(route)) return;
      preloadedRoutes.add(route);
      router.prefetch(route);
    },
    [router],
  );

  useEffect(() => {
    const routesToPreload = routePreloadMap[pathname] || [];
    const timer = setTimeout(() => {
      routesToPreload.forEach(preloadRoute);
    }, 1000);

    return () => clearTimeout(timer);
  }, [pathname, preloadRoute]);
};
