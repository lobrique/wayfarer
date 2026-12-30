import { randomUUID } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

// Made fresh for each run. Workers inherit them from this process.
process.env.E2E_PASSCODE ??= randomUUID();
process.env.E2E_PARTNER_PASSCODE ??= randomUUID();
process.env.E2E_SESSION_SECRET ??= randomUUID().repeat(2);

const PORT = 3100;
export const UNCONFIGURED_PORT = 3101;

const env = {
  WAYFARER_PASSCODE: process.env.E2E_PASSCODE,
  WAYFARER_PARTNER_PASSCODE: process.env.E2E_PARTNER_PASSCODE,
  SESSION_SECRET: process.env.E2E_SESSION_SECRET,
  DATABASE_URL: process.env.E2E_DATABASE_URL ?? "pglite:.data/e2e",
  DATABASE_URL_UNPOOLED: "",
  MODEL_PROVIDER: "fake",
};

const ciE2e = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: !ciE2e,
  // CI e2e shares one Postgres database; parallel projects/workers race on fixture ids.
  workers: ciE2e ? 1 : undefined,
  forbidOnly: ciE2e,
  retries: ciE2e ? 1 : 0,
  reporter: ciE2e ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: ciE2e
    ? [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }]
    : [
        { name: "mobile", use: { ...devices["Pixel 7"] } },
        { name: "desktop", use: { ...devices["Desktop Chrome"] } },
      ],
  // Both serve the production build, so run `pnpm build` first.
  webServer: [
    {
      command: `pnpm db:migrate && pnpm db:seed && pnpm exec tsx --conditions=react-server scripts/seed-e2e.ts && pnpm start --port ${PORT}`,
      url: `http://localhost:${PORT}/unlock`,
      env,
    },
    {
      command: `pnpm start --port ${UNCONFIGURED_PORT}`,
      url: `http://localhost:${UNCONFIGURED_PORT}/unlock`,
      env: { ...env, WAYFARER_PASSCODE: "", DATABASE_URL: "pglite:memory://" },
    },
  ],
});
