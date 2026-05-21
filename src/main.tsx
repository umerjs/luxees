// main.tsx — Provider hierarchy (outermost → innermost):
// QueryClientProvider → ErrorBoundary → ThemeProvider → AuthProvider → AuthGateProvider
//   → CartProvider → AbilityProvider → AdminAuthProvider
//   → StoreSettingsProvider → NotificationProvider → App
//
// QueryClientProvider is outermost so ALL contexts can call useQueryClient().
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { AbilityProvider } from "@/contexts/AbilityContext";
import { AdminAuthProvider } from "@/contexts/AdminAuthContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AuthGateProvider } from "@/contexts/AuthGateContext";
import { CartProvider } from "@/contexts/CartContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { StoreSettingsProvider } from "@/contexts/StoreSettingsContext";
import {
  NotificationProvider,
  NotificationPermissionBanner,
} from "@/components/NotificationProvider";
import { initSentry } from "@/lib/sentry";
import ErrorBoundary from "@/components/ErrorBoundary";
import App from "@/App";
import "@/index.css";

// Initialize Sentry for error tracking
initSentry();

// Flush only stale Supabase API caches (auth, rest, realtime) from previous SW builds.
// We preserve image/font caches for performance — only purge the caches that caused auth bugs.
if ("serviceWorker" in navigator && "caches" in window) {
  const STALE_API_CACHES = ["api-cache", "supabase-cache"];
  caches.keys().then((names) => {
    for (const name of names) {
      if (STALE_API_CACHES.includes(name)) {
        caches.delete(name);
      }
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AuthGateProvider>
            <CartProvider>
              <AbilityProvider>
                <AdminAuthProvider>
                  <StoreSettingsProvider>
                    <NotificationProvider>
                      <NotificationPermissionBanner />
                      <App />
                    </NotificationProvider>
                  </StoreSettingsProvider>
                </AdminAuthProvider>
              </AbilityProvider>
            </CartProvider>
          </AuthGateProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </QueryClientProvider>
);