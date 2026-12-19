import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Proxies /api requests to the Flask backend during local development,
// so the React app can call fetch("/api/...") without CORS headaches.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
