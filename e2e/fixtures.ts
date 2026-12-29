import { randomUUID } from "node:crypto";
import { test as base, expect, type Cookie } from "@playwright/test";

/** The seeded world from src/fixtures/pells-landing.ts. */
export const SEEDED_WORLD = {
  title: "Low Water at Pell's Landing",
  path: "/worlds/a0000000-0000-4000-8000-000000000001",
};

export const passcode = () => process.env.E2E_PASSCODE!;
export const partnerPasscode = () => process.env.E2E_PARTNER_PASSCODE!;

import { TEST_TRAITS } from "../src/features/creator/test-traits";
import { generateWorldTitle } from "../src/world-title/generate";

/** A valid body for POST /api/worlds. */
export const worldRequest = () => {
  const preset = "custom" as const;
  const titleSeed = 99;
  return {
    requestId: randomUUID(),
    preset,
    title: generateWorldTitle(preset, titleSeed),
    titleSeed,
    character: { name: "Ansel Birch", bio: "", traits: [...TEST_TRAITS] },
    openingPremise: "A quiet inn waits where the charter road bends into the rain.",
    premiseMode: "surprise",
    premiseHookType: null,
    centralConflict: "The inn keeps secrets the charter road was meant to bypass.",
    settings: {
      tone: "Grounded & Literary",
      structure: "open_sandbox",
      consequences: "realistic",
      toneCustom: null,
      turnLength: "snappy",
      turnLengthAdaptive: false,
      rngFrequency: "key_moments",
      tapToRoll: false,
      modelUsageStop: "balanced",
      magicTechLevel: 30,
    },
  };
};

/**
 * Each test gets its own client address, so wrong guesses in one test cannot
 * throttle another. Use `signedIn` for tests that start past the gate.
 *
 * Each worker unlocks once and its tests share that session, because the app
 * limits unlocks per hour across all addresses.
 */
export const test = base.extend<{ signedIn: void }, { sessionCookies: Cookie[] }>({
  extraHTTPHeaders: async ({}, use) => use({ "x-real-ip": randomUUID() }),
  sessionCookies: [
    async ({ playwright }, use, { project }) => {
      const request = await playwright.request.newContext({
        baseURL: project.use.baseURL,
        extraHTTPHeaders: { "x-real-ip": randomUUID() },
      });
      const response = await request.post("/api/unlock", { form: { passcode: passcode() } });
      expect(new URL(response.url()).pathname).toBe("/");
      const { cookies } = await request.storageState();
      await request.dispose();
      await use(cookies);
    },
    { scope: "worker" },
  ],
  signedIn: async ({ context, sessionCookies }, use) => {
    await context.addCookies(sessionCookies);
    await use();
  },
});

export { expect };
