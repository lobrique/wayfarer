import { expect, SEEDED_WORLD, test } from "./fixtures";

const drawer = (page: import("@playwright/test").Page) =>
  page.getByRole("dialog", { name: "World details" });

test.beforeEach(async ({ signedIn: _ }) => {});

test.describe("state change pills (WAY-66)", () => {
  test.beforeEach(({ page }) => page.goto(SEEDED_WORLD.path));

  test.describe("mobile portrait", () => {
    test.beforeEach(({}, testInfo) => {
      test.skip(testInfo.project.name !== "mobile", "mobile portrait layout only");
    });

    test("NPC meet and relationship pills use story tint tokens", async ({ page }) => {
      const metDunstan = page.getByTestId("state-pill-npc-met-Dunstan-Orr");
      await expect(metDunstan).toBeVisible();
      await expect(metDunstan).toContainText("Met: Dunstan Orr");
      await expect(metDunstan).toHaveClass(/text-npc-1/);
      await expect(metDunstan).toHaveClass(/portrait-play:motion-safe:animate-npc-met-emphasis/);

      const maraTrust = page.getByTestId("state-pill-relationship-Mara-Pell").first();
      await expect(maraTrust).toBeVisible();
      await expect(maraTrust).toHaveClass(/text-npc-0/);
      await expect(maraTrust).not.toHaveClass(/animate-npc-met-emphasis/);
    });

    test("tapping a tinted meet pill opens the drawer on People", async ({ page }) => {
      await page.getByTestId("state-pill-npc-met-Dunstan-Orr").click();
      await expect(drawer(page)).toBeVisible();
      await expect(drawer(page).getByRole("tab", { name: "People", selected: true })).toBeVisible();
      await expect(drawer(page).locator('[data-highlight="true"]')).toContainText("Dunstan Orr");
    });
  });
});
