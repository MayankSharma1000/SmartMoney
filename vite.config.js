import path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");

  return {
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    /* The app and API share one address, as they will when deployed. */
    server: { proxy: { "/api": `http://localhost:${env.PORT || 5500}` } }
  };
});
