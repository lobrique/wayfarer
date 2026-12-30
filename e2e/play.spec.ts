import { expect, SEEDED_WORLD, test } from "./fixtures";

/** Mutable copies for play-flow tests. See scripts/seed-e2e.ts. */
const OWN_WORLD: Record<string, string> = {
  mobile: "/worlds/a0000000-0003-4000-8000-000000000001",
  desktop: "/worlds/a0000000-0004-4000-8000-000000000001",
};

test.beforeEach(async ({ signedIn: _ }) => {});

test.describe("reading the seeded world", () => {
  test.beforeEach(({ page }) => page.goto(SEEDED_WORLD.path));

  test("shows the latest scene choices in the footer", async ({ page }) => {
    await expect(page.getByRole("button", { name: /survey the wall/ })).toBeVisible();
    await expect(page.getByText("The key goes in.")).toBeVisible();
  });

  test("shows opening scene text in the reading view", async ({ page }) => {
    await expect(page.getByText("Pell's Landing smells of hot tar")).toBeVisible();
  });

  test("shows opening choices at turn zero", async ({ page }) => {
    await page.goto("/worlds/a0000000-0005-4000-8000-000000000001");
    await expect(page.getByRole("button", { name: /why the ferries are aground/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /survey the wall/ })).toHaveCount(0);
  });

  test.describe("mobile play polish (WAY-37 P3)", () => {
    test.beforeEach(({}, testInfo) => {
      test.skip(testInfo.project.name !== "mobile", "mobile portrait layout only");
    });

    test("shows header status and opening card at turn zero", async ({ page }) => {
      await page.goto("/worlds/a0000000-0005-4000-8000-000000000001");
      await expect(page.getByTestId("play-header-status")).toContainText("Pell's Landing");
      await expect(page.getByTestId("play-header-status")).toContainText("Opening scene");
      await expect(page.getByTestId("play-opening-card")).toBeVisible();
      await expect(page.getByText("The river is vanishing")).toBeVisible();
      await expect(page.getByTestId("play-opening-romance-cast")).toContainText(
        "Two romance threads are possible",
      );
      await expect(page.getByTestId("play-opening-romance-cast")).toContainText(
        "2 recurring interests",
      );
      await page.getByRole("button", { name: "Start reading" }).click();
      await expect(page.getByTestId("play-opening-card")).toHaveCount(0);
    });

    test("reader mode keeps the scroll position at the top on load and after dismissing the opening card", async ({
      page,
    }) => {
      await page.goto("/worlds/a0000000-0005-4000-8000-000000000001");
      const main = page.locator("main");
      await expect(main).toBeVisible();
      await expect.poll(async () => main.evaluate((el) => el.scrollTop)).toBe(0);
      await page.getByRole("button", { name: "Start reading" }).click();
      await expect.poll(async () => main.evaluate((el) => el.scrollTop)).toBe(0);
    });

    test("marks risky choices with dice hints when adventure dice are on", async ({ page }) => {
      await page.goto(SEEDED_WORLD.path);
      const risky = page.getByRole("button", {
        name: /Risky choice, may roll dice: Hold up your chain/,
      });
      await expect(risky).toBeVisible();
      await page.getByRole("button", { name: "Why is this risky in the story?" }).first().click();
      await expect(
        page.getByText(/He has a crossbow and you are alone at the sluice/),
      ).toBeVisible();
    });

    test("starts at the latest scene when resuming a world in progress", async ({ page }) => {
      await page.goto(SEEDED_WORLD.path);
      const main = page.locator("main");
      await expect
        .poll(async () => main.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
        .toBeLessThanOrEqual(120);
      await main.evaluate((el) => {
        el.scrollTop = 0;
      });
      await page.reload();
      await expect
        .poll(async () => main.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
        .toBeLessThanOrEqual(120);
      await page.getByRole("link", { name: "Back to your worlds" }).click();
      await page.getByRole("link", { name: SEEDED_WORLD.title }).click();
      await expect
        .poll(async () => main.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
        .toBeLessThanOrEqual(120);
      await expect(page.getByText("The key goes in.")).toBeVisible();
    });

    test("shows a stale reopen recap after a long break", async ({ page }) => {
      await page.goto("/worlds/a0000000-0007-4000-8000-000000000001");
      await expect(page.getByTestId("play-recap-card")).toBeVisible();
      await expect(page.getByText("You questioned the toll keeper")).toBeVisible();
      await page.getByRole("button", { name: "Continue reading" }).click();
      await expect(page.getByTestId("play-recap-card")).toHaveCount(0);
    });

    test("scrolls to the bottom when a choice is selected", async ({ page }) => {
      await page.route("**/api/worlds/**/turns", (route) => {
        if (route.request().method() === "POST") route.abort("failed");
        else route.continue();
      });
      await page.goto(SEEDED_WORLD.path);
      const main = page.locator("main");
      await main.evaluate((el) => {
        el.scrollTop = 0;
      });
      await page.getByRole("button", { name: /Ask him who pays him/ }).click();
      await expect(page.getByText("Ask him who pays him to sit up there.")).toBeVisible();
      await expect
        .poll(async () => main.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
        .toBeLessThanOrEqual(120);
    });

    test("collapses the choice footer for more reading space", async ({ page }) => {
      await page.goto(SEEDED_WORLD.path);
      const main = page.locator("main");
      const choice = page.getByRole("button", { name: /Ask him who pays him/ });
      await expect(choice).toBeVisible();
      const expandedHeight = await main.evaluate((el) => el.getBoundingClientRect().height);
      await page.getByTestId("play-footer-toggle").click();
      await expect(choice).toBeHidden();
      await expect
        .poll(async () => main.evaluate((el) => el.getBoundingClientRect().height))
        .toBeGreaterThan(expandedHeight);
      await page.getByTestId("play-footer-toggle").click();
      await expect(choice).toBeVisible();
    });
  });

  test("shows a roll pill on an earlier turn", async ({ page }) => {
    await expect(page.getByText(/d20 \(14\) \+ Silver-Tongued \(\+2\)/)).toBeVisible();
  });
});

test.describe("play flow", () => {
  test.describe.configure({ mode: "serial" });

  let path: string;
  test.beforeEach(async ({ page }, { project }) => {
    path = OWN_WORLD[project.name]!;
    await page.goto(path);
  });

  test("takes a turn and can undo it", async ({ page }) => {
    const choice = page.getByRole("button", {
      name: /Ask him who pays him to sit up there/,
    });
    await choice.click();
    await expect(page.locator("article").filter({ hasText: "Ask him who pays him" })).toBeVisible();
    await expect(page.getByText("Rain ticks against the shutters")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("button", { name: /Ask the innkeeper/ })).toBeVisible();

    await page.getByRole("button", { name: "Turn options" }).click();
    const undone = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" && response.url().includes("/undo") && response.ok(),
    );
    await page.getByRole("button", { name: "Undo last turn" }).click();
    await undone;
    await expect(page.getByRole("button", { name: /Ask him who pays him/ })).toBeVisible();
    await expect(page.getByText("Rain ticks against the shutters")).toHaveCount(0);
  });

  test("submits freeform action", async ({ page }) => {
    await page.getByLabel("Or describe your own action").fill("Look for cart tracks in the mud.");
    await page.getByRole("button", { name: "Go", exact: true }).click();
    await expect(page.getByText("Rain ticks against the shutters")).toBeVisible({
      timeout: 30_000,
    });
  });
});
