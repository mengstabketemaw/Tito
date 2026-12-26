import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// `npm run build` makes the installable offline web app (dist/).
// `vite build --mode preview` makes a copy without the offline worker, for hosts
// that don't allow service workers (e.g. a shared preview page).
export default defineConfig(({ mode }) => ({
  base: "./",
  build: { outDir: mode === "preview" ? "dist-preview" : "dist" },
  plugins: [
    react(),
    mode !== "preview" &&
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: false,
        includeAssets: ["icon.svg", "icon-192.png", "icon-512.png"],
        manifest: {
          name: "Tito: Grade 9 Maths",
          short_name: "Tito",
          description: "Study the Grade 9 Maths textbook with lessons that re-teach until you get it.",
          theme_color: "#1d3fbf",
          background_color: "#ffffff",
          display: "standalone",
          start_url: "./",
          icons: [
            { src: "icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
            { src: "icon.svg", sizes: "any", type: "image/svg+xml" },
          ],
        },
        workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"] },
      }),
  ],
}));
