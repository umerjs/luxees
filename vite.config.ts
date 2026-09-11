import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  base: "/",
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  server: {
    host: "0.0.0.0",
    port: 5000,
    allowedHosts: true,
  },
  plugins: [
    react(),
    tailwindcss(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt", "assets/**"],
      manifest: {
        name: "Luxee Premium Fashion",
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
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/auth\//,
          /^\/rest\//,
          /^\/realtime\//,
        ],
        runtimeCaching: [
          {
            urlPattern:
              /^https:\/\/[^/]+\.supabase\.co\/(auth|rest|realtime)\/.*/i,
            handler: "NetworkOnly",
          },
          {
            urlPattern: /^https:\/\/[^/]+\.supabase\.co\/functions\/.*/i,
            handler: "NetworkOnly",
          },
          {
            urlPattern:
              /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-storage-images",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 7,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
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
    include: [
      "react",
      "react-dom",
      "framer-motion",
      "@supabase/supabase-js",
      "@tanstack/react-query",
    ],
    force: true,
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /node_modules\/(react|react-dom|react-router-dom)\//,
            },
            {
              name: "vendor-supabase",
              test: /node_modules\/@supabase\/supabase-js\//,
            },
            {
              name: "vendor-query",
              test: /node_modules\/@tanstack\/react-query\//,
            },
            {
              name: "vendor-ui",
              test: /node_modules\/(@radix-ui\/|class-variance-authority|clsx|tailwind-merge)\//,
            },
            {
              name: "vendor-charts",
              test: /node_modules\/recharts\//,
            },
            {
              name: "vendor-editor",
              test: /node_modules\/@tiptap\//,
            },
            {
              name: "vendor-animation",
              test: /node_modules\/framer-motion\//,
            },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 500,
  },
}));
