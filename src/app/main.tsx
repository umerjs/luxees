import { createRoot } from "react-dom/client";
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
import { initSentry } from "@/shared/lib/sentry";
import ErrorBoundary from "@/app/providers/ErrorBoundary";
import App from "@/app/App";
import "@/app/index.css";

// Initialize Sentry for error tracking
initSentry();

// ── Chunk-load error recovery ─────────────────────────────────────────────────
// When a lazy-loaded JS chunk fails (stale service-worker cache, new deployment
// with changed hash names, or network blip) the browser throws an unhandled
// rejection. We detect it, wipe all caches, and do ONE hard reload so the user
// gets the fresh chunks automatically.  A sessionStorage flag prevents an
// infinite reload loop if the file is genuinely missing.
const CHUNK_RELOAD_KEY = "luxee:chunk_reload";
window.addEventListener("unhandledrejection", (event) => {
  const msg = (event.reason as Error | undefined)?.message ?? "";
  const isChunkError =
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Unable to preload CSS for") ||
    msg.includes("error loading dynamically imported module");

  if (!isChunkError) return;
  event.preventDefault();

  if (sessionStorage.getItem(CHUNK_RELOAD_KEY)) return;
  sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");

  if ("caches" in window) {
    caches
      .keys()
      .then((names) => Promise.all(names.map((n) => caches.delete(n))))
      .then(() => globalThis.location.reload());
  } else {
    globalThis.location.reload();
  }
});

// Clear the reload guard once the app boots successfully so future navigations
// can still auto-recover.
window.addEventListener("load", () => {
  sessionStorage.removeItem(CHUNK_RELOAD_KEY);
});

// ── Stale API-cache purge ─────────────────────────────────────────────────────
// Flush only stale Supabase API caches from previous SW builds.
// Image / font caches are preserved for performance.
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
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
              <AbilityProvider>
                <StoreSettingsProvider>
                  <NotificationProvider>
                    <NotificationPermissionBanner />
                    <App />
                  </NotificationProvider>
                </StoreSettingsProvider>
              </AbilityProvider>
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  </Provider>,
);
