import { expect, SEEDED_WORLD, test } from "./fixtures";

test.beforeEach(async ({ signedIn: _ }) => {});

test("opens a world from the library and its details drawer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: SEEDED_WORLD.title }).click();
  await expect(page.getByRole("heading", { name: SEEDED_WORLD.title })).toBeVisible();
  await expect(page.getByText("The key goes in.")).toBeVisible();

  await page.getByRole("button", { name: "Open Codex" }).click();
  await expect(page.getByRole("dialog", { name: "Codex" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("link", { name: "Back to your worlds" }).click();
  await expect(page.getByRole("heading", { name: "Your worlds" })).toBeVisible();
});

test("never sends the hidden plot to the browser", async ({ page }) => {
  const html = await (await page.request.get(SEEDED_WORLD.path)).text();
  expect(html).toContain("The key goes in.");
  expect(html).not.toMatch(/Aldous Venn|silver seam|hiddenPlot|worldBible|isSecret/);
});

test("reaches the new world entry", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "New World" }).click();
  await expect(page).toHaveURL("/worlds/new");
  await expect(page.getByRole("heading", { name: "New world" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Guided romance academy/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Classic creator/ })).toBeVisible();
});

test("pins classic creator step footer on mobile portrait", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/worlds/new/classic");
  const footer = page.getByRole("navigation", { name: "Setup steps" });
  await expect(footer).toBeVisible();
  const box = await footer.boundingBox();
  expect(box).not.toBeNull();
  const viewport = page.viewportSize()!;
  expect(box!.y + box!.height).toBeGreaterThan(viewport.height - 140);
});

test("opens guided romance setup with academy presets only", async ({ page }) => {
  await page.goto("/worlds/new/romance");
  await page.getByRole("button", { name: "Begin guided setup" }).click();
  await expect(page.getByRole("heading", { name: "Inspired by" })).toBeVisible();
  await expect(page.getByText("Step 1 of 9")).toBeVisible();
  await page.getByRole("button", { name: "Next: Branch" }).click();
  await expect(page.getByRole("heading", { name: "Branch world" })).toBeVisible();
  await page.getByRole("button", { name: "Next: Cast" }).click();
  await expect(page.getByRole("heading", { name: "Cast & scope" })).toBeVisible();
  await page.getByRole("button", { name: "Next: Twist" }).click();
  await expect(page.getByRole("heading", { name: "Twist reveal" })).toBeVisible();
  await page.getByRole("button", { name: "Next: Academy" }).click();
  await expect(page.getByText("Starlight Academy")).toBeVisible();
  await expect(page.getByText("Cyberpunk Noir")).toHaveCount(0);
});

test("shows a not-found page for an unknown world or address", async ({ page }) => {
  for (const path of ["/nope", "/worlds/nonsense", `/worlds/${crypto.randomUUID()}`]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  }
});

for (const [label, theme] of [
  ["Dark", "dark"],
  ["Light", "light"],
  ["Warm sepia", "sepia"],
] as const) {
  test(`keeps the ${theme} theme after a reload and fits the screen`, async ({ page }) => {
    await page.goto("/");
    await page.getByTitle(label).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(page.getByRole("radio", { name: label })).toBeChecked();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
