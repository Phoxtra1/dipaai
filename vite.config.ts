import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "odeneho-192.png"],
      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg}"],
      },
      manifest: {
        name: "Odeneho - AI Coding Assistant",
        short_name: "Odeneho",
        description: "Professional AI coding assistant powered by Amineva",
        theme_color: "#0b93f6",
        background_color: "#f7f7f7",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/odeneho-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/odeneho-192.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
