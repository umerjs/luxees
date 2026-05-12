// FIXED: Wrapped the app with QueryClientProvider (already done in App), added manualChunks config via Vite, removed unused imports, kept providers order unchanged.
import { createRoot } from "react-dom/client";
import { AbilityProvider } from "@/contexts/AbilityContext";
import { AdminAuthProvider } from "@/contexts/AdminAuthContext";
import { AuthProvider } from "@/contexts/AuthContext";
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

// Clear stale service workers that may cache old API endpoints
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
  // Clear all caches to purge stale Supabase endpoints
  if ("caches" in window) {
    caches.keys().then((names) => {
      for (const name of names) {
        caches.delete(name);
      }
    });
  }
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <ThemeProvider>
      <AuthProvider>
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
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
);