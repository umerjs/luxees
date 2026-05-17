import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    port: 5000,
    allowedHosts: true,
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt", "assets/**"],
      manifest: {
        name: "LUXE Premium Fashion",
        short_name: "LUXE",
        description: "Discover timeless pieces that define modern elegance",
        theme_color: "#f97316",
        background_color: "#fef3c7",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "/favicon.ico",
            sizes: "64x64 32x32 24x24 16x16",
            type: "image/x-icon",
          },
        ],
        categories: ["shopping", "lifestyle"],
        shortcuts: [
          {
            name: "Shop New Arrivals",
            url: "/new-arrivals",
            description: "Browse latest fashion pieces",
          },
          {
            name: "My Orders",
            url: "/order-history",
            description: "Track your orders",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff,woff2}"],
        navigateFallback: "/index.html",
        // Never intercept Supabase API, auth, realtime, or storage API calls
        navigateFallbackDenylist: [/^\/api /, /^\/auth\//, /^\/rest\//, /^\/realtime\//],
        // Exclude ALL Supabase authenticated endpoints from runtime caching
        // These include: /auth/v1/*, /rest/v1/*, /realtime/v1/*
        // Only Supabase Storage public bucket URLs (images) may be cached
        runtimeCaching: [
          {
            // Block caching of ALL Supabase auth, rest, and realtime API endpoints.
            // This prevents stale JWT tokens and session data from being served.
            urlPattern: /^https:\/\/[^/]+\.supabase\.co\/(auth|rest|realtime)\/.*/i,
            handler: "NetworkOnly",
          },
          {
            // Edge Functions: NetworkFirst with a short timeout — never serve stale auth
            urlPattern: /^https:\/\/[^/]+\.supabase\.co\/functions\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "edge-functions-cache",
              networkTimeoutSeconds: 8,
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 2, // 2 minutes max — keeps responses fresh
              },
              cacheableResponse: {
                statuses: [200], // Only cache explicit 200s, not opaque responses
              },
            },
          },
          {
            // Supabase Storage public bucket images only (not API responses)
            urlPattern: /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-storage-images",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            // Local and CDN images
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
            },
          },
          {
            // Google Fonts — immutable, safe to cache long-term
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "framer-motion"],
    force: true,
  },
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;

          const normalized = id.replaceAll("\\", "/");

          if (normalized.includes("/@supabase/")) return "supabase";
          if (normalized.includes("/@tanstack/")) return "tanstack";
          if (
            normalized.includes("/react-hook-form/") ||
            normalized.includes("/@hookform/") ||
            normalized.includes("/zod/")
          ) {
            return "forms";
          }
          if (
            normalized.includes("/@radix-ui/") ||
            normalized.includes("/framer-motion/") ||
            normalized.includes("/lucide-react/")
          ) {
            return "ui-kit";
          }
          if (normalized.includes("/@tiptap/")) return "editor";
          if (normalized.includes("/recharts/")) return "charts";
          if (normalized.includes("/date-fns/")) return "date-utils";
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
}));
