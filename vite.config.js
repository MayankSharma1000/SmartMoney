import path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");

  return {
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    server: {
      proxy: {
        /*
         * The app and API share one address, as they will when deployed. That
         * address is passed on unchanged, so the API accepts a phone on the same
         * Wi-Fi and still refuses other websites.
         */
        "/api": { target: `http://localhost:${env.PORT || 5500}`, changeOrigin: false }
      }
    }
  };
});
