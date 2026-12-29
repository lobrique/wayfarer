import { expect, test } from "./fixtures";

/** Seeded copy with `tapToRoll: true`. See scripts/seed-e2e.ts. */
const TAP_TO_ROLL_WORLD = "/worlds/a0000000-0006-4000-8000-000000000001";

test.describe("tap to roll", () => {
  test.beforeEach(async ({ signedIn: _, page }, { project }) => {
    test.skip(project.name !== "mobile", "mobile portrait only");
    await page.goto(TAP_TO_ROLL_WORLD);
  });

  test("reveals the server roll before narration and keeps the outcome on re-tap", async ({
    page,
  }) => {
    await page
      .getByLabel("Or describe your own action")
      .fill("Bluff that the survey charter names him personally responsible for the clay wall.");
    await page.getByRole("button", { name: "Go", exact: true }).click();

    const tapButton = page.getByRole("button", { name: "Tap to roll the d20" });
    await expect(tapButton).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Rain ticks against the shutters")).toHaveCount(0);

    await tapButton.click();
    const rollLine = page
      .locator("article")
      .last()
      .getByText(/d20 \(\d+\)/);
    await expect(rollLine).toBeVisible();
    const firstText = await rollLine.textContent();
    expect(await rollLine.textContent()).toBe(firstText);

    await expect(page.getByText("Rain ticks against the shutters")).toBeVisible({
      timeout: 10_000,
    });
  });
});
