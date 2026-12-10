import { defineConfig, devices } from "@playwright/test";

// The frontend URL. `just verify` brings the app up (compose) before running
// these flows, so the config does not start servers itself.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:5173";

// Без токена приложение закрыто. `just` берёт его из .env, а здесь мы кладём его
// в браузер заранее, как будто пользователь уже ввёл его один раз.
const token = process.env.RECALL_ACCESS_TOKEN ?? "";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "list" : "line",
  use: {
    baseURL,
    trace: "on-first-retry",
    storageState: {
      cookies: [],
      origins: [
        {
          origin: new URL(baseURL).origin,
          localStorage: [{ name: "recall-token", value: token }],
        },
      ],
    },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
