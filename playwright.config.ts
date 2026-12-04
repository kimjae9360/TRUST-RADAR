import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    headless: true,
    channel: "msedge",
    viewport: { width: 1440, height: 960 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run start -- --port 3100",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: false,
      timeout: 60000,
      env: {
        RADAR_LOCAL_PREVIEW: "true",
        RADAR_DB_PATH: "./data/e2e.sqlite",
        CRON_SECRET: "e2e-only-not-a-live-secret-0123456789",
      },
    },
    {
      command: "npm run start -- --port 3101",
      url: "http://127.0.0.1:3101",
      reuseExistingServer: false,
      timeout: 60000,
      env: {
        RADAR_LOCAL_PREVIEW: "false",
        VERCEL: "1",
        RADAR_PUBLIC_ACCESS: "false",
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
        RADAR_DB_PATH: "./data/e2e-denied.sqlite",
      },
    },
  ],
});
