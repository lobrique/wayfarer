import { expect, partnerPasscode, test } from "./fixtures";

test.beforeEach(async ({ signedIn: _ }) => {});

test("signs out and can unlock a different library", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Account" }).click();
  await expect(page.getByRole("menu")).toContainText("Primary library");
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Wayfarer", level: 1 })).toBeVisible();
  await expect(page.getByLabel("Passcode")).toBeVisible();

  await page.getByLabel("Passcode").fill(partnerPasscode());
  await page.getByRole("button", { name: "Unlock" }).click();
  await page.getByRole("button", { name: "Account" }).click();
  await expect(page.getByRole("menu")).toContainText("Partner library");
});

test("shows recently played heading on the library", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Recently played")).toBeVisible();
});
