import { expect, SEEDED_WORLD, test } from "./fixtures";

test.beforeEach(async ({ signedIn: _ }) => {});

test.describe("NPC story tints (WAY-38 P4)", () => {
  test.beforeEach(({ page }) => page.goto(SEEDED_WORLD.path));

  test.describe("mobile portrait", () => {
    test.beforeEach(({}, testInfo) => {
      test.skip(testInfo.project.name !== "mobile", "mobile portrait layout only");
    });

    test("tapping a tinted NPC name opens the detail sheet", async ({ page }) => {
      const mara = page.getByTestId("npc-name-b0000000-0000-4000-8000-000000000001");
      await expect(mara).toBeVisible();
      await mara.click();
      const sheet = page.getByTestId("npc-bottom-sheet");
      await expect(sheet).toBeVisible();
      await expect(sheet).toContainText("Mara Pell");
      await expect(sheet).toContainText("Ferry-keeper");
      await expect(sheet).toContainText("Pell's Landing");
    });
  });
});
