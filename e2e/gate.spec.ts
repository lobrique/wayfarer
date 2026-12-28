import { UNCONFIGURED_PORT } from "../playwright.config";
import { expect, passcode, SEEDED_WORLD, test } from "./fixtures";

test("sends a signed-out visitor to unlock, then on to the page they wanted", async ({
  page,
  context,
}) => {
  await page.goto(SEEDED_WORLD.path);
  await expect(page).toHaveURL(/\/unlock\?next=/);

  await page.getByLabel("Passcode").fill("not the passcode");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("That passcode is not right.")).toBeVisible();

  await page.getByLabel("Passcode").fill(passcode());
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("heading", { name: SEEDED_WORLD.title })).toBeVisible();

  const cookie = (await context.cookies()).find(({ name }) => name === "wayfarer_session");
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
});

test("stops guessing after five tries, even with the right passcode", async ({ page }) => {
  const unlock = (guess: string) =>
    page.request.post("/api/unlock", { form: { passcode: guess }, maxRedirects: 0 });
  for (let i = 0; i < 5; i++) {
    expect((await unlock("wrong guess")).headers().location).toBe("/unlock?error=incorrect");
  }
  const response = await unlock(passcode());
  expect(response.headers().location).toBe("/unlock?error=throttled");
  expect(response.headers()["set-cookie"]).toBeUndefined();
});

test("covers pages, API routes and paths that do not exist", async ({ request }) => {
  for (const path of [
    "/",
    "/worlds/new",
    "/not-a-page",
    "/_next/image?url=%2Ficon.svg&w=64&q=75",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
  }
  for (const path of ["/api/worlds", "/api/not-a-route"]) {
    const response = await request.post(path, { data: {} });
    expect(response.status(), path).toBe(401);
  }
  const forged = await request.get("/", {
    maxRedirects: 0,
    headers: { cookie: "wayfarer_session=forged", "x-middleware-subrequest": "proxy:proxy:proxy" },
  });
  expect(forged.status()).toBe(307);
});

test("serves the manifest and its icons without a session", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ display: "standalone", start_url: "/" });
  for (const { src } of [...manifest.icons, { src: "/icon.svg" }, { src: "/apple-icon.png" }]) {
    const icon = await request.get(src, { maxRedirects: 0 });
    expect(icon.status(), src).toBe(200);
  }
});

test("stays locked when the passcode is not configured", async ({ page }) => {
  const origin = `http://localhost:${UNCONFIGURED_PORT}`;
  await page.goto(origin);
  await expect(page.getByRole("alert").filter({ hasText: "Wayfarer is locked" })).toBeVisible();
  await expect(page.getByLabel("Passcode")).toHaveCount(0);

  const unlock = await page.request.post(`${origin}/api/unlock`, {
    form: { passcode: "" },
    maxRedirects: 0,
  });
  expect(unlock.headers()["set-cookie"]).toBeUndefined();
  expect((await page.request.post(`${origin}/api/worlds`)).status()).toBe(401);
});
