import type { BrowserContext, Page } from "@playwright/test";
import { expect, passcode, partnerPasscode, SEEDED_WORLD, test, worldRequest } from "./fixtures";

const NARRATION_END = "waits to see what you do next.";

/**
 * Holds every turn's stream after three words of narration until `releaseTurn`
 * runs. The fake provider answers at once, so nothing else would show a turn
 * that is still being written.
 */
async function holdNarration(page: Page) {
  await page.addInitScript(() => {
    const hold = () => {
      const decoder = new TextDecoder();
      const encoder = new TextEncoder();
      const released = new Promise<void>((resolve) =>
        Object.assign(window, { releaseTurn: resolve }),
      );
      let words = 0;
      let rest = "";
      return new TransformStream<Uint8Array, Uint8Array>({
        async transform(chunk, controller) {
          const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
          rest = lines.pop()!;
          for (const line of lines) {
            if (line.includes('"narration_delta"') && ++words === 4) await released;
            controller.enqueue(encoder.encode(`${line}\n`));
          }
        },
      });
    };
    const send = window.fetch;
    window.fetch = async (...args) => {
      const response = await send(...args);
      if (!response.body || !String(args[0]).endsWith("/turns")) return response;
      return new Response(response.body.pipeThrough(hold()), response);
    };
  });
}

const releaseTurn = (page: Page) =>
  page.evaluate(() => (window as unknown as { releaseTurn: () => void }).releaseTurn());

async function unlock(page: Page, code: string) {
  await page.goto("/");
  await page.getByLabel("Passcode").fill(code);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("heading", { name: "Your worlds" })).toBeVisible();
}

async function createWorld(context: BrowserContext): Promise<string> {
  const response = await context.request.post("/api/worlds", { data: worldRequest() });
  const created = JSON.parse((await response.text()).trim().split("\n").at(-1)!);
  expect(created).toMatchObject({ type: "world_created" });
  return created.worldId;
}

test("plays a new world from the passcode to an undone turn", async ({ page }) => {
  await holdNarration(page);
  const drawer = page.getByRole("dialog", { name: "Codex" });
  const panel = drawer.getByRole("tabpanel");
  const scenes = page.getByRole("article");
  const openDrawer = async (section: string) => {
    await page.getByRole("button", { name: "Open Codex" }).click();
    await drawer.getByRole("tab", { name: section }).click();
  };
  const closeDrawer = async () => {
    await page.getByRole("button", { name: "Close Codex" }).click();
    await expect(drawer).toHaveCount(0);
  };

  await unlock(page, passcode());

  await page.getByRole("link", { name: "New World" }).click();
  await page.getByRole("link", { name: /Classic creator/ }).click();
  await page.getByRole("button", { name: "Next: Story" }).click();
  await page.getByRole("button", { name: "Next: Character" }).click();
  await page.getByLabel("Name").fill("Ansel Birch");
  await page.getByRole("button", { name: /^Observant/ }).click();
  await page.getByRole("button", { name: /^Stubborn/ }).click();
  await page.getByRole("button", { name: "Next: Rules" }).click();
  await page.getByRole("button", { name: "Next: Premise" }).click();
  await page.getByRole("button", { name: "Preview a surprise premise" }).click();
  await expect(page.getByRole("button", { name: "Use this premise" })).toBeVisible({
    timeout: 15_000,
  });
  await page.getByRole("button", { name: "Use this premise" }).click();
  await page.getByRole("button", { name: "Create World" }).click();
  await expect(page.getByText("You duck under the lintel at Harrow's Rest")).toBeVisible();
  await expect(scenes).toHaveCount(1);

  // A choice, seen while it is still being written.
  const choice = "Ask the innkeeper who just stood up.";
  await page.getByRole("button", { name: choice }).click();
  await expect(scenes).toHaveCount(2);
  await expect(scenes.last()).toContainText(choice);
  await expect(scenes.last()).toContainText("You commit to");
  await expect(scenes.last()).not.toContainText(NARRATION_END);
  await expect(page.getByRole("list", { name: "Choices" })).toHaveCount(0);
  await releaseTurn(page);
  await expect(scenes.last()).toContainText(NARRATION_END);
  // Forward-looking choices must not repeat the action the player just took.
  await expect(page.getByRole("button", { name: choice })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Meet the stranger's eye and hold it." }),
  ).toBeVisible();

  // The player's own action, with a roll and something gained.
  const action = "Sneak over and pick up the coin.";
  // Typed at once: the refresh that follows a turn must not clear it.
  await page.getByLabel("Or describe your own action").fill(action);
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await expect(scenes).toHaveCount(3);
  await expect(scenes.last()).toContainText(action);
  await expect(scenes.last().getByLabel(/^Roll: d20 \(\d+\).*vs DC 13/)).toBeVisible();
  await expect(scenes.last()).not.toContainText(NARRATION_END);
  await releaseTurn(page);
  await expect(scenes.last()).toContainText(NARRATION_END);
  await scenes.last().getByRole("button", { name: "Gained: Bent Coin" }).click();
  await expect(panel.getByText("Bent Coin")).toBeVisible();
  await closeDrawer();

  await openDrawer("Settings");
  await panel.getByRole("radio", { name: "Novel" }).click();
  await expect(panel.getByRole("status")).toHaveText("Saved. Applies from the next turn.");
  await drawer.getByRole("tab", { name: "Story" }).click();
  await panel.getByRole("button", { name: "Edit story so far" }).click();
  const story = "You came in from the rain and took a coin.";
  await panel.getByRole("textbox", { name: "Story so far" }).fill(story);
  await panel.getByRole("button", { name: "Save" }).click();
  await expect(panel.getByRole("status")).toHaveText("Saved. The next turn will use it.");
  await closeDrawer();

  // Undo takes back the turn, but not what the player wrote or set.
  await expect(page.getByRole("button", { name: "Turn options" })).toBeEnabled();
  await page.getByRole("button", { name: "Turn options" }).click();
  await expect(page.getByRole("button", { name: "Undo last turn" })).toBeEnabled();
  const undone = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" && response.url().includes("/undo") && response.ok(),
  );
  await page.getByRole("button", { name: "Undo last turn" }).click();
  await undone;
  await expect(scenes).toHaveCount(2);
  await page.reload();
  await expect(scenes).toHaveCount(2);
  await expect(page.getByText(action)).toHaveCount(0);
  await openDrawer("You");
  await expect(panel.getByText("Travel Papers")).toBeVisible();
  await expect(panel.getByText("Bent Coin")).toHaveCount(0);
  await drawer.getByRole("tab", { name: "Settings" }).click();
  await expect(panel.getByRole("radio", { name: "Novel" })).toBeChecked();
  await drawer.getByRole("tab", { name: "Story" }).click();
  await expect(panel.getByText(story)).toBeVisible();
});

test("keeps the primary and partner libraries apart", async ({ page, browser, sessionCookies }) => {
  const primary = await browser.newContext();
  await primary.addCookies(sessionCookies);
  await unlock(page, partnerPasscode());

  const partnerWorld = `/worlds/${await createWorld(page.context())}`;
  const primaryWorld = SEEDED_WORLD.path;
  const card = (tab: Page, path: string) => tab.locator(`a[href="${path}"]`);
  const primaryPage = await primary.newPage();

  for (const [tab, own, other] of [
    [page, partnerWorld, primaryWorld],
    [primaryPage, primaryWorld, partnerWorld],
  ] as const) {
    await tab.goto("/");
    await expect(card(tab, own)).toBeVisible();
    await expect(card(tab, other)).toHaveCount(0);
    expect((await tab.goto(own))?.status()).toBe(200);
    expect((await tab.goto(other))?.status()).toBe(404);
    await expect(tab.getByRole("heading", { name: "Nothing here" })).toBeVisible();

    const api = `/api${other}`;
    const turn = {
      requestId: crypto.randomUUID(),
      turnNumber: 1,
      action: { kind: "freeform", text: "Look around." },
      deepScene: false,
    };
    const { request } = tab;
    const answers = {
      scenes: await request.get(`${api}/scenes`),
      turns: await request.post(`${api}/turns`, { data: turn }),
      undo: await request.post(`${api}/undo`, { data: { turnNumber: 1 } }),
      settings: await request.patch(`${api}/settings`, { data: { turnLength: "novel" } }),
      story: await request.put(`${api}/story`, {
        data: { storySoFar: "Not yours.", baseStorySoFar: "" },
      }),
    };
    for (const [route, answer] of Object.entries(answers)) expect(answer.status(), route).toBe(404);
  }
  await primary.close();
});
