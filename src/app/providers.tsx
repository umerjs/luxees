"use client";

import { Suspense, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { queryClient } from "@/shared/lib/queryClient";
import { store } from "@/store";
import { AbilityProvider } from "@/app/providers/AbilityContext";
import { AuthProvider } from "@/app/providers/AuthContext";
import { CartProvider } from "@/app/providers/CartContext";
import { ThemeProvider } from "@/app/providers/ThemeContext";
import { StoreSettingsProvider } from "@/app/providers/StoreSettingsContext";
import {
  NotificationProvider,
  NotificationPermissionBanner,
} from "@/app/providers/NotificationProvider";
import ErrorBoundary from "@/app/providers/ErrorBoundary";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { Toaster } from "@/shared/ui/sonner";
import { MobileBottomNav } from "@/app/components/MobileBottomNav";
import { ScrollToTop } from "@/app/components/ScrollToTop";
import { useRoutePreload } from "@/shared/hooks/useRoutePreload";
import { usePageTracking } from "@/shared/hooks/usePageTracking";

function RouteObservers() {
  useRoutePreload();
  usePageTracking();
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ErrorBoundary>
          <ThemeProvider>
            <AuthProvider>
              <CartProvider>
                <AbilityProvider>
                  <StoreSettingsProvider>
                    <NotificationProvider>
                      <TooltipProvider>
                        <NotificationPermissionBanner />
                        <ScrollToTop />
                        {/* Route observers read search params; isolate them so they
                            never force the page itself into client-only rendering. */}
                        <Suspense fallback={null}>
                          <RouteObservers />
                        </Suspense>
                        <div className="pb-16 md:pb-0">{children}</div>
                        <MobileBottomNav />
                        <Toaster />
                      </TooltipProvider>
                    </NotificationProvider>
                  </StoreSettingsProvider>
                </AbilityProvider>
              </CartProvider>
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </QueryClientProvider>
    </Provider>
  );
}
