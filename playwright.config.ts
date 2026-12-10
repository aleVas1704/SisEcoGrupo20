import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: process.env.ECOSERIES_BASE_URL || "http://127.0.0.1:5173",
    channel: process.env.ECOSERIES_BROWSER || undefined,
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  webServer: process.env.ECOSERIES_BASE_URL ? undefined : {
    command: "npm run dev",
    url: "http://127.0.0.1:5173/api/health",
    reuseExistingServer: true,
    timeout: 90000,
  },
});
