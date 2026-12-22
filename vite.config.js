import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // GitHub Pages serves the site from a folder named after the repository
  base: process.env.BASE_PATH || "/",
  plugins: [react()],
  // The map draws in a separate worker file
  worker: { format: "es" },
  build: { chunkSizeWarningLimit: 1500 },
  server: { port: 3000 },
  test: {
    environment: "jsdom",
    globals: true,
  },
});
