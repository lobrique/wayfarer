import type { Page } from "@playwright/test";
import { expect, SEEDED_WORLD, test } from "./fixtures";

const meta = (page: Page, name: string) => page.locator(`head meta[name="${name}"]`);

/** Width and height from a PNG file's header. */
const pngSize = (file: Buffer) => `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`;

test("describes an installable app before anyone signs in", async ({ page, request }) => {
  await page.goto("/unlock");
  await expect(meta(page, "apple-mobile-web-app-capable")).toHaveAttribute("content", "yes");
  await expect(meta(page, "apple-mobile-web-app-title")).toHaveAttribute("content", "Wayfarer");
  await expect(meta(page, "viewport")).toHaveAttribute("content", /viewport-fit=cover/);

  const icon = await page.locator('head link[rel="apple-touch-icon"]').getAttribute("href");
  const appleIcon = await request.get(icon!, { maxRedirects: 0 });
  expect(pngSize(await appleIcon.body())).toBe("180x180");

  const link = await page.locator('head link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(link!, { maxRedirects: 0 })).json();
  expect(manifest).toMatchObject({ name: "Wayfarer", scope: "/", display: "standalone" });
  for (const { src, sizes } of manifest.icons) {
    const file = await request.get(src, { maxRedirects: 0 });
    expect(pngSize(await file.body()), src).toBe(sizes);
  }
});

for (const [theme, style] of [
  ["dark", "black-translucent"],
  ["light", "default"],
  ["sepia", "default"],
] as const) {
  test(`keeps the iOS status bar readable on the ${theme} theme`, async ({ page, context }) => {
    const url = test.info().project.use.baseURL!;
    await context.addCookies([{ name: "wayfarer_theme", value: theme, url }]);
    await page.goto("/unlock");
    await expect(meta(page, "apple-mobile-web-app-status-bar-style")).toHaveAttribute(
      "content",
      style,
    );
  });
}

test("uses text fields large enough that iOS does not zoom in", async ({ page, signedIn: _ }) => {
  await page.goto(SEEDED_WORLD.path);
  const field = page.getByLabel("Or describe your own action");
  const size = await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(16);
});
