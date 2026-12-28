import type { Page } from "@playwright/test";
import { expect, SEEDED_WORLD, test } from "./fixtures";

test.beforeEach(async ({ signedIn: _ }) => {});

const primary = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function fillInWorld(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "New World" }).click();
  await page.getByText("Cyberpunk Noir").click();
  await primary(page, "Next: Character").click();
  await page.getByLabel("Name").fill("Ansel Birch");
  await page.getByRole("button", { name: "Observant" }).click();
  await page.getByLabel("Add your own trait").fill("Tone-Deaf");
  await page.getByLabel("Add your own trait").press("Enter");
  await primary(page, "Next: Rules").click();
}

test("creates a world, opens it and finds it in the library", async ({ page }) => {
  await fillInWorld(page);
  await expect(page.getByRole("radio", { name: "Gritty & Noir" })).toBeChecked();
  await page.getByText("Hardcore").click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const reply = page.waitForResponse((response) => response.url().endsWith("/api/worlds"));
  await primary(page, "Create World").click();
  await expect(page.getByText("You duck under the lintel at Harrow's Rest")).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Lantern Road" })).toBeVisible();

  // The fake provider's hidden plot and secret facts.
  const secrets = /mass grave|Warden Oske|road closed again|hiddenPlot|worldBible|isSecret/;
  expect((await reply).status()).toBe(200);
  const path = new URL(page.url()).pathname;
  expect(await (await page.request.get(path)).text()).not.toMatch(secrets);

  // Back skips the finished form.
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Your worlds" })).toBeVisible();
  const card = page.getByRole("listitem").filter({ has: page.locator(`a[href="${path}"]`) });
  await expect(card).toContainText("Frontier fantasy");
  await expect(card).toContainText("Harrow's Rest · Day 1, evening");
  await expect(card).toContainText("Just begun");
  await card.getByRole("link", { name: "Resume The Lantern Road" }).click();
  await expect(page).toHaveURL(path);
});

test("shows progress, keeps the player's input after a failure, then retries", async ({ page }) => {
  await fillInWorld(page);

  let fail = () => {};
  const failed = new Promise<void>((resolve) => (fail = resolve));
  const requestIds: string[] = [];
  await page.route("**/api/worlds", async (route) => {
    requestIds.push(route.request().postDataJSON().requestId);
    if (requestIds.length > 1) return route.continue();
    await failed;
    await route.fulfill({
      status: 503,
      json: { error: { code: "model_rate_limited", message: "Too busy.", retryable: true } },
    });
  });

  await primary(page, "Create World").click();
  await expect(page.getByRole("heading", { name: "Creating your world" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Shaping the world and its people");
  fail();
  await expect(page.getByRole("alert").filter({ hasText: "Too busy." })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("radio", { name: "Cyberpunk Noir" })).toBeChecked();
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByLabel("Name")).toHaveValue("Ansel Birch");
  await expect(page.getByRole("button", { name: "Tone-Deaf" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await primary(page, "Next: Rules").click();
  await primary(page, "Create World").click();
  await expect(page).toHaveURL(/\/worlds\/[0-9a-f-]{36}$/);
  expect(new Set(requestIds).size).toBe(1);
  expect(requestIds).toHaveLength(2);
});

test("makes one world from repeated requests", async ({ page }) => {
  const data = {
    requestId: crypto.randomUUID(),
    preset: "custom",
    player: { name: "Ansel Birch", bio: "", traits: ["Observant", "Stubborn"] },
    openingPremise: null,
    settings: {
      tone: "Grounded & Literary",
      structure: "open_sandbox",
      consequences: "realistic",
      pacing: "snappy",
      rngFrequency: "key_moments",
      modelUsageTier: 2,
    },
  };
  const create = async () => {
    const body = await (await page.request.post("/api/worlds", { data })).text();
    return JSON.parse(body.trim().split("\n").at(-1)!);
  };
  const [first, second] = await Promise.all([create(), create()]);
  expect(first).toMatchObject({ type: "world_created" });
  expect(second).toEqual(first);
  expect(await create()).toEqual(first);
});

test("says what is missing and moves to it", async ({ page }) => {
  await page.goto("/worlds/new");
  await page.getByRole("button", { name: "Rules", exact: true }).click();
  await primary(page, "Create World").click();
  await expect(page.getByText("Give your character a name.")).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();
});

test("shows the seeded world's place and progress in the library", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("listitem").filter({ hasText: SEEDED_WORLD.title });
  await expect(card).toContainText("The Upper Sluice · Day 2, dusk");
  await expect(card).toContainText("5 turns");
});
