import type { Locator, Page } from "@playwright/test";
import { expect, SEEDED_WORLD, test } from "./fixtures";

/** Copies of the seeded world that these tests may change. Made by scripts/seed-e2e.ts. */
const OWN_WORLD: Record<string, string> = {
  mobile: "/worlds/a0000000-0001-4000-8000-000000000001",
  desktop: "/worlds/a0000000-0002-4000-8000-000000000001",
};

const drawer = (page: Page) => page.getByRole("dialog", { name: "Codex" });

async function openDrawer(page: Page, section?: string): Promise<Locator> {
  await page.getByRole("button", { name: "Open Codex" }).click();
  await expect(drawer(page)).toBeVisible();
  if (section) await drawer(page).getByRole("tab", { name: section }).click();
  return drawer(page).getByRole("tabpanel");
}

test.beforeEach(async ({ signedIn: _ }) => {});

test.describe("reading the seeded world", () => {
  test.beforeEach(({ page }) => page.goto(SEEDED_WORLD.path));

  test("shows the character", async ({ page }) => {
    const panel = await openDrawer(page);
    await expect(panel.getByRole("heading", { name: "Ines Corrow" })).toBeVisible();
    await expect(panel.getByText("Silver-Tongued")).toBeVisible();
    await expect(panel.getByText("Stitched palm, wrenched shoulder")).toBeVisible();
    await expect(panel.getByText("The Upper Sluice")).toBeVisible();
  });

  test("shows people with trust, affection, and jealousy meters", async ({ page }) => {
    const panel = await openDrawer(page, "People");
    await expect(panel.getByRole("heading", { name: "Mara Pell" })).toBeVisible();
    await expect(panel.getByText("Love interest")).toBeVisible();
    const trust = panel.getByRole("meter", { name: "Trust with Mara Pell" });
    await expect(trust).toHaveAttribute("aria-valuemin", "-10");
    await expect(trust).toHaveAttribute("aria-valuemax", "10");
    await expect(trust).toHaveAttribute("aria-valuenow", "3");
    await expect(trust).toHaveAttribute("aria-valuetext", "+3, Trusting");
    await expect(panel.getByRole("meter", { name: "Affection for Mara Pell" })).toHaveAttribute(
      "aria-valuenow",
      "4",
    );
    await expect(panel.getByText("You took the brass key from the toll boathouse.")).toBeVisible();
    await expect(panel.getByRole("meter")).toHaveCount(9);
  });

  test("shows coin balance and inventory use under You", async ({ page }) => {
    const panel = await openDrawer(page, "You");
    await expect(panel.getByText("Coin", { exact: true })).toBeVisible();
    await expect(panel.getByText("12")).toBeVisible();
    const items = panel.locator('h3:has-text("Inventory") + ul > li');
    await expect(items).toHaveCount(5);
    await expect(items.first()).toContainText("Brass Key");
    await expect(items.first()).toContainText("Key item");
    await expect(items.filter({ hasText: "Silver Marks" })).toContainText("× 10");
    await panel.getByRole("button", { name: "Use" }).first().click();
    await expect(panel.getByText("Feeling steadier.")).toBeVisible();
  });

  test("shows reputation under You, including a negative score", async ({ page }) => {
    const panel = await openDrawer(page, "You");
    await expect(
      panel.getByRole("meter", { name: "Reputation with River Toll Office" }),
    ).toHaveAttribute("aria-valuetext", "\u22122, Suspicious");
    await expect(panel.getByText("They settle their own disputes.")).toBeVisible();
  });

  test("works by keyboard, keeps focus inside and gives it back", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Open Codex" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const tab = (name: string) => drawer(page).getByRole("tab", { name });
    await expect(tab("You")).toBeFocused();

    await page.keyboard.press("ArrowRight");
    await expect(tab("People")).toBeFocused();
    await expect(drawer(page).getByRole("meter")).toHaveCount(9);
    await page.keyboard.press("End");
    await expect(tab("Settings")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(tab("You")).toHaveAttribute("aria-selected", "true");

    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      const escaped = await page.evaluate(
        () =>
          document.activeElement !== document.body && !document.activeElement?.closest("dialog"),
      );
      expect(escaped).toBe(false);
    }

    await page.keyboard.press("Escape");
    await expect(drawer(page)).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("closes from its button and from the backdrop", async ({ page }) => {
    await openDrawer(page);
    await page.getByRole("button", { name: "Close Codex" }).click();
    await expect(drawer(page)).toHaveCount(0);
    await openDrawer(page);
    await page.mouse.click(5, 300);
    await expect(drawer(page)).toHaveCount(0);
  });

  test("opens at a section on request and fits the screen", async ({ page }) => {
    // Sends what openWorldDrawer("people") sends, again if the page was not ready to hear it.
    await expect(async () => {
      await page.evaluate(() =>
        window.dispatchEvent(new CustomEvent("wayfarer:open-world-drawer", { detail: "people" })),
      );
      await expect(drawer(page)).toBeVisible({ timeout: 500 });
    }).toPass();
    await expect(drawer(page).getByRole("tab", { name: "People" })).toBeFocused();

    for (const name of ["You", "People", "Story", "Settings"]) {
      const tab = drawer(page).getByRole("tab", { name });
      await tab.click();
      expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      const panel = drawer(page).getByRole("tabpanel");
      expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth), name).toBe(0);
    }
  });

  test("slides in, or appears at once with reduced motion", async ({ page }) => {
    const duration = () =>
      page
        .locator("dialog")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(await duration()).toContain("0.25s");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(
      await page
        .locator("dialog")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionProperty),
    ).toBe("none");
    await openDrawer(page);
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toHaveCount(0);
  });

  test("puts a setting back and says so when saving fails", async ({ page }) => {
    await page.route("**/settings", (route) => route.abort());
    const panel = await openDrawer(page, "Settings");
    const dice = panel.getByRole("group", { name: "Dice rolls" });
    await dice.getByRole("radio", { name: "Frequent" }).click();
    await expect(dice.getByRole("alert")).toContainText("still Key Moments Only");
    await expect(dice.getByRole("radio", { name: "Key Moments Only" })).toBeChecked();

    const slider = panel.getByRole("slider", { name: "Model usage" });
    await slider.press("ArrowRight");
    await expect(panel.getByText("still Balanced")).toBeVisible();
    await expect(slider).toHaveValue("2");
  });

  test("reports a setting that fails to save after the drawer closed", async ({ page }) => {
    let fail = () => {};
    const closed = new Promise<void>((resolve) => (fail = resolve));
    await page.route("**/settings", async (route) => {
      await closed;
      await route.fulfill({ status: 500, body: "" });
    });
    const panel = await openDrawer(page, "Settings");
    await panel.getByRole("radio", { name: "Novel" }).click();
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toHaveCount(0);
    fail();
    await expect(page.getByText("Turn length: change not saved.")).toBeVisible();
    await page.getByRole("button", { name: "Review" }).click();
    await expect(drawer(page).getByText("still Snappy")).toBeVisible();
    await expect(drawer(page).getByRole("radio", { name: "Snappy" })).toBeChecked();
  });
});

test.describe("changing a world", () => {
  // These share one world per project.
  test.describe.configure({ mode: "serial" });

  let path: string;
  test.beforeEach(async ({ page }, { project }) => {
    path = OWN_WORLD[project.name]!;
    await page.goto(path);
  });

  const reset = {
    tone: "Grounded & Literary",
    toneCustom: null,
    structure: "sandbox_with_plot",
    consequences: "realistic",
    turnLength: "snappy",
    turnLengthAdaptive: false,
    rngFrequency: "key_moments",
    tapToRoll: false,
    modelUsageStop: "balanced",
  };

  test("shows saved status in the settings panel after a change", async ({ page }) => {
    await page.request.patch(`/api${path}/settings`, { data: reset });
    await page.reload();
    const panel = await openDrawer(page, "Settings");
    await expect(panel.getByRole("radio", { name: "Hardcore" })).not.toBeChecked();
    const saved = page.waitForResponse(
      (response) => response.request().method() === "PATCH" && response.url().includes("/settings"),
    );
    await panel.getByRole("radio", { name: "Hardcore" }).click();
    await saved;
    await expect(panel.getByRole("status")).toHaveText("Saved. Applies from the next turn.");
  });

  test("saves every setting right away", async ({ page }) => {
    await page.request.patch(`/api${path}/settings`, { data: reset });
    await page.reload();
    const panel = await openDrawer(page, "Settings");
    const slider = panel.getByRole("slider", { name: "Model usage" });
    await expect(slider).toHaveAttribute("aria-valuetext", "Balanced");
    await slider.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "Rich");
    for (const name of ["Off", "Focused Questline", "Hardcore", "Novel"]) {
      await panel.getByRole("radio", { name, exact: true }).click();
    }
    const tone = panel.getByRole("textbox", { name: "Tone" });
    await tone.fill("Dry and unhurried");
    const toneSaved = page.waitForResponse(
      (response) =>
        response.request().method() === "PATCH" &&
        response.url().includes("/settings") &&
        response.ok(),
    );
    await tone.press("Enter");
    await toneSaved;
    await expect(
      page.getByRole("status").filter({ hasText: "Saved. New rules apply" }),
    ).toBeVisible();

    await page.reload();
    await openDrawer(page, "Settings");
    await expect(slider).toHaveValue("3");
    for (const name of ["Off", "Focused Questline", "Hardcore", "Novel"]) {
      await expect(panel.getByRole("radio", { name, exact: true })).toBeChecked();
    }
    await expect(tone).toHaveValue("Dry and unhurried");
  });

  test("keeps the last of several quick changes", async ({ page }) => {
    const panel = await openDrawer(page, "Settings");
    const dice = panel.getByRole("group", { name: "Dice rolls" });
    for (const name of ["Off", "Frequent", "Key Moments Only", "Frequent"]) {
      await dice.getByRole("radio", { name }).click();
    }
    await expect(
      page.getByRole("status").filter({ hasText: "Saved. New rules apply" }),
    ).toBeVisible();
    await expect(dice.getByRole("radio", { name: "Frequent" })).toBeChecked();
    await page.reload();
    await openDrawer(page, "Settings");
    await expect(dice.getByRole("radio", { name: "Frequent" })).toBeChecked();
  });

  test("saves a tone that was still being typed when the drawer closed", async ({ page }) => {
    const panel = await openDrawer(page, "Settings");
    const words = `Quiet and odd ${Date.now()}`;
    await panel.getByRole("textbox", { name: "Tone" }).fill(words);
    const saved = page.waitForResponse("**/settings");
    await page.keyboard.press("Escape");
    expect((await saved).ok()).toBe(true);
    await page.reload();
    await openDrawer(page, "Settings");
    await expect(panel.getByRole("textbox", { name: "Tone" })).toHaveValue(words);
  });

  test("edits the story so far", async ({ page }) => {
    const panel = await openDrawer(page, "Story");
    await panel.getByRole("button", { name: "Edit story so far" }).click();
    const box = panel.getByRole("textbox", { name: "Story so far" });
    await expect(box).toBeFocused();
    const words = `You kept the key. ${Date.now()}`;
    await box.fill(words);
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(panel.getByText(words)).toBeVisible();
    await expect(panel.getByRole("button", { name: "Edit story so far" })).toBeFocused();
    await page.reload();
    await openDrawer(page, "Story");
    await expect(panel.getByText(words)).toBeVisible();
  });

  test("warns before unsaved story edits are lost", async ({ page }) => {
    const panel = await openDrawer(page, "Story");
    const saved = await panel.locator("p.prose-story").first().innerText();
    await panel.getByRole("button", { name: "Edit story so far" }).click();
    const box = panel.getByRole("textbox", { name: "Story so far" });
    await box.fill("Half a thought");

    // Looking at another section keeps the edit.
    await drawer(page).getByRole("tab", { name: "People" }).click();
    await drawer(page)
      .getByRole("tab", { name: /Story.*unsaved edits/ })
      .click();
    await expect(box).toHaveValue("Half a thought");

    const warning = page.getByRole("alertdialog", { name: "Discard your story edits?" });
    await page.keyboard.press("Escape");
    await expect(warning.getByRole("button", { name: "Keep editing" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(warning).toHaveCount(0);
    await expect(box).toHaveValue("Half a thought");

    // Reloading asks too, and the text is still there afterwards.
    const asked = page.waitForEvent("dialog").then(async (dialog) => {
      expect(dialog.type()).toBe("beforeunload");
      await dialog.accept();
    });
    await Promise.all([asked, page.reload()]);
    await page.getByRole("button", { name: "Open Codex" }).click();
    await expect(box).toHaveValue("Half a thought");
    await expect(panel.getByText("unsaved edits from your last visit")).toBeVisible();

    await page.getByRole("button", { name: "Close Codex" }).click();
    await warning.getByRole("button", { name: "Discard edits" }).click();
    await expect(drawer(page)).toHaveCount(0);
    await openDrawer(page, "Story");
    await expect(panel.getByText(saved)).toBeVisible();
    await expect(box).toHaveCount(0);
  });

  test("does not overwrite a newer story from another tab", async ({ page, context }) => {
    const other = await context.newPage();
    await other.goto(path);
    const edit = async (tab: Page, words: string) => {
      const panel = drawer(tab).getByRole("tabpanel");
      await panel.getByRole("textbox", { name: "Story so far" }).fill(words);
      await panel.getByRole("button", { name: "Save" }).click();
    };
    for (const tab of [page, other]) {
      const panel = await openDrawer(tab, "Story");
      await panel.getByRole("button", { name: "Edit story so far" }).click();
    }
    const [theirs, mine] = [`Theirs ${Date.now()}`, `Mine ${Date.now()}`];
    await edit(other, theirs);
    await expect(drawer(other).getByText("Saved.")).toBeVisible();
    await edit(page, mine);

    const panel = drawer(page).getByRole("tabpanel");
    await expect(panel.getByTestId("newer-story")).toHaveText(theirs);
    await expect(panel.getByRole("textbox", { name: "Story so far" })).toHaveValue(mine);
    await panel.getByRole("button", { name: "Replace with mine" }).click();
    await expect(panel.getByText(mine)).toBeVisible();
    await expect(panel.getByRole("button", { name: "Edit story so far" })).toBeVisible();
  });

  test("never receives the hidden plot or a secret fact", async ({ page }) => {
    const bodies: Promise<string>[] = [];
    page.on("response", (response) => {
      if (/\/worlds\//.test(response.url())) bodies.push(response.text().catch(() => ""));
    });
    await page.reload();
    const panel = await openDrawer(page, "People");
    await expect(panel.getByRole("meter")).toHaveCount(9);
    await drawer(page).getByRole("tab", { name: "Settings" }).click();
    const refreshed = page.waitForResponse((response) => response.url().includes("_rsc"));
    await panel.getByRole("slider", { name: "Model usage" }).press("Home");
    await panel.getByRole("slider", { name: "Model usage" }).press("End");
    await (await refreshed).finished();
    await expect(
      page.getByRole("status").filter({ hasText: "Saved. New rules apply" }),
    ).toBeVisible();

    const sent = (await Promise.all(bodies)).join("\n");
    expect(sent).toContain("You took the brass key from the toll boathouse.");
    expect(sent).not.toMatch(
      /Aldous Venn|silver seam|rope marks|who drowned her brother|under orders|hiddenPlot|worldBible|isSecret/i,
    );
  });
});
