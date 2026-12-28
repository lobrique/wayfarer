import { randomUUID } from "node:crypto";
import { test as base, expect } from "@playwright/test";

/** The seeded world from src/fixtures/pells-landing.ts. */
export const SEEDED_WORLD = {
  title: "Low Water at Pell's Landing",
  path: "/worlds/a0000000-0000-4000-8000-000000000001",
};

export const passcode = () => process.env.E2E_PASSCODE!;

/**
 * Each test gets its own client address, so wrong guesses in one test cannot
 * throttle another. Use `signedIn` for tests that start past the gate.
 */
export const test = base.extend<{ signedIn: void }>({
  extraHTTPHeaders: async ({}, use) => use({ "x-real-ip": randomUUID() }),
  signedIn: async ({ page }, use) => {
    const response = await page.request.post("/api/unlock", { form: { passcode: passcode() } });
    expect(new URL(response.url()).pathname).toBe("/");
    await use();
  },
});

export { expect };
