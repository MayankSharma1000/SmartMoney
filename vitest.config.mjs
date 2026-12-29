import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["server/tests/**/*.test.js"],
    setupFiles: ["server/tests/setup.js"],
    testTimeout: 30000,
    hookTimeout: 30000
  }
});
