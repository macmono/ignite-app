import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the linked Supabase project with demo accounts
// (npm run demo:seed first; npm run demo:clean afterwards). They share one
// database, so they run one at a time, in file order.
// Set E2E_BASE_URL to test a deployed site (e.g. the live Vercel address) instead of a local build.
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : // Always a fresh server on 3100, so a leftover one never serves an old build to the tests.
      // If 3100 is busy, Playwright stops with a clear error: stop that server first.
      // (Screenshots use 3200: npm run screens.)
      { command: "npx next start -p 3100", url: BASE, reuseExistingServer: false, timeout: 120_000 },
});
