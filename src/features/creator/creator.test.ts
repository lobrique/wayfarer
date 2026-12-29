import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createWorldRequestSchema,
  DEFAULT_WORLD_SETTINGS,
  worldPresetSchema,
  worldSettingsSchema,
  type CreateWorldEvent,
} from "@/contracts";
import { createWorld } from "./create-world";
import {
  changeSettings,
  choosePreset,
  editDraft,
  findProblems,
  newDraft,
  resetRulesToPreset,
  reshuffleTitle,
  toggleTrait,
  toRequest,
} from "./draft";
import { generateWorldTitle } from "@/world-title/generate";
import { PRESETS, presetSettings } from "./options";
import { poolTraitByName } from "./trait-pools";
import { TEST_TRAITS } from "./test-traits";

const completeDraft = () =>
  editDraft(newDraft(), {
    name: "Ansel Birch",
    traits: [...TEST_TRAITS],
    premise: "The ferry brings you in after dusk.",
    centralConflict: "You must earn trust before the landing shares what it knows.",
  });

describe("presets", () => {
  it("cover every preset with valid settings", () => {
    expect(PRESETS.map(({ value }) => value)).toEqual(worldPresetSchema.options);
    for (const { value } of PRESETS) {
      expect(worldSettingsSchema.parse(presetSettings(value))).toEqual(presetSettings(value));
    }
  });

  it("start from the defaults in the spec", () => {
    expect(newDraft().settings).toEqual(presetSettings("low_magic_frontier"));
    expect(presetSettings("custom")).toEqual(DEFAULT_WORLD_SETTINGS);
  });

  it("fill in settings but keep the ones the player changed", () => {
    const cozy = choosePreset(newDraft(), "modern_slice_of_life");
    expect(cozy.settings).toMatchObject({ consequences: "forgiving", rngFrequency: "off" });

    const changed = changeSettings(cozy, { consequences: "hardcore" });
    expect(changed.changedSettings).toEqual(["consequences"]);
    const noir = choosePreset(changed, "cyberpunk_noir");
    expect(noir.settings).toMatchObject({
      tone: "Gritty & Noir",
      consequences: "hardcore",
      rngFrequency: "key_moments",
    });
  });

  it("clears customized rules when resetting to the preset", () => {
    const cozy = choosePreset(newDraft(), "modern_slice_of_life");
    const edited = changeSettings(cozy, { consequences: "hardcore", modelUsageStop: "max" });
    const reset = resetRulesToPreset(edited);
    expect(reset.settings).toEqual(cozy.settings);
    expect(reset.changedSettings).toEqual([]);
  });
});

describe("draft", () => {
  it("becomes a valid request", () => {
    const request = toRequest(completeDraft());
    expect(createWorldRequestSchema.parse(request)).toEqual(request);
    expect(request.openingPremise).toBe("The ferry brings you in after dusk.");
    expect(request.premiseMode).toBe("surprise");
    expect(request.title).toBeTruthy();
    expect(request.titleSeed).toBeGreaterThanOrEqual(0);
  });

  it("shuffles and presets titles from the seed", () => {
    const draft = newDraft();
    const reshuffled = reshuffleTitle(draft);
    expect(reshuffled.titleSeed).toBe((draft.titleSeed + 1) >>> 0);
    expect(reshuffled.title).toBe(generateWorldTitle(reshuffled.preset, reshuffled.titleSeed));
    const switched = choosePreset(draft, "cyberpunk_noir");
    expect(switched.title).toBe(generateWorldTitle("cyberpunk_noir", switched.titleSeed));
  });

  it("sends a confirmed premise from the premise step", () => {
    const draft = editDraft(completeDraft(), {
      premiseMode: "own",
      premise: "The lamp is already lit.",
    });
    expect(toRequest(draft).openingPremise).toBe("The lamp is already lit.");
    expect(toRequest(draft).premiseMode).toBe("own");
    expect(
      toRequest(editDraft(draft, { premiseMode: "pick_three", premiseHookType: "rivalry_spark" }))
        .premiseHookType,
    ).toBe("rivalry_spark");
  });

  it("keeps its request id for a retry and renews it after an edit", () => {
    const draft = completeDraft();
    expect(toRequest(draft).requestId).toBe(toRequest(draft).requestId);
    expect(editDraft(draft, { name: "Wren" }).requestId).not.toBe(draft.requestId);
  });

  it("allows three traits and ignores duplicates when removing one", () => {
    const warm = poolTraitByName("Warm");
    expect(warm).toBeDefined();
    const three = toggleTrait(completeDraft(), warm!);
    expect(three.traits).toHaveLength(3);
    expect(toggleTrait(three, warm!).traits).toHaveLength(2);
  });

  it("lists what is missing in screen order", () => {
    const blank = changeSettings(editDraft(newDraft(), { premiseMode: "own" as const }), {
      tone: " ",
    });
    expect(findProblems(blank).map(({ field }) => field)).toEqual([
      "premise",
      "name",
      "traits",
      "tone",
    ]);
    expect(findProblems(completeDraft())).toEqual([]);
  });
});

describe("createWorld", () => {
  afterEach(() => vi.unstubAllGlobals());

  const worldId = "6f1b0f0e-9c57-4c1c-8f5e-0a4f6f0f7b11";
  const progress: CreateWorldEvent = { type: "progress", stage: "opening", title: "Low Tide" };
  const lines = (...events: CreateWorldEvent[]) =>
    new Response(events.map((event) => `${JSON.stringify(event)}\n`).join("\n"));
  const run = (reply: () => Promise<Response>, onProgress = vi.fn()) => {
    vi.stubGlobal("fetch", vi.fn(reply));
    return createWorld(toRequest(completeDraft()), onProgress, new AbortController().signal);
  };

  it("reports progress and returns the new world", async () => {
    const onProgress = vi.fn();
    const created: CreateWorldEvent = { type: "world_created", worldId };
    expect(await run(async () => lines(progress, created), onProgress)).toEqual({ worldId });
    expect(onProgress).toHaveBeenCalledExactlyOnceWith(progress);
  });

  it("passes on errors from the stream and from before it", async () => {
    const error = { code: "model_rate_limited", message: "Busy.", retryable: true } as const;
    expect(await run(async () => lines(progress, { type: "creation_failed", error }))).toEqual({
      error,
    });
    expect(await run(async () => Response.json({ error }, { status: 503 }))).toEqual({ error });
  });

  it.each([
    ["the network fails", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the stream stops early", async () => lines(progress)],
    ["the reply is not ours", async () => new Response("<html>", { status: 502 })],
  ])("offers a retry when %s", async (_label, reply) => {
    expect(await run(reply)).toMatchObject({ error: { retryable: true } });
  });
});
