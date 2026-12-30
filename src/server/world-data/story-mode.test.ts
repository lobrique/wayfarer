import { describe, expect, it } from "vitest";
import type { DrawerData, PlayData, Scene } from "@/contracts";
import { HARDCORE_DEATH_REASON } from "@/server/rules/consequences";
import { pellsLanding } from "@/fixtures/pells-landing";
import { toDrawerData, toWorldSettings, toWorldSummary } from "./views";
import {
  stripDrawerDataForStoryMode,
  stripPlayDataForStoryMode,
  stripSceneForStoryMode,
  turnRulesSettings,
} from "./story-mode";

const baseScene: Scene = {
  id: crypto.randomUUID(),
  turnNumber: 1,
  userAction: "Test",
  roll: {
    attempt: "Talk",
    d20: 12,
    modifiers: [],
    total: 12,
    dc: 10,
    tier: "clean_success",
  },
  narrativeText: "You try.",
  choices: [{ id: "1", text: "Wait", isRisky: false }],
  changes: [
    { kind: "item_gained", name: "Lantern", quantity: 1 },
    { kind: "reputation", name: "Guild", delta: 1, label: "Friendly" },
    { kind: "world_ended", reason: HARDCORE_DEATH_REASON },
  ],
  createdAt: new Date().toISOString(),
};

describe("story mode client payload", () => {
  it("strips adventure systems in relationship mode", () => {
    const scene = stripSceneForStoryMode(baseScene, "relationship");
    expect(scene.roll).toBeNull();
    expect(scene.changes).toEqual([]);
  });

  it("removes inventory, factions, and fortune from drawer data", () => {
    const row = { ...pellsLanding.world, storyMode: "relationship" as const };
    const drawer: DrawerData = {
      ...toDrawerData(
        {
          world: row,
          character: pellsLanding.character,
          traits: pellsLanding.characterTraits,
          npcs: pellsLanding.npcs,
          inventory: pellsLanding.inventory,
          factions: pellsLanding.factions,
        },
        { usedUnits: 0, budgetUnits: 100, periodLabel: "This month" },
      ),
      undoAvailable: true,
      qualityExportEnabled: false,
      recentScenes: [],
    };
    const stripped = stripDrawerDataForStoryMode(drawer);
    expect(stripped.inventory).toEqual([]);
    expect(stripped.factions).toEqual([]);
    expect(stripped.character.fortunePoints).toBe(0);
    expect(stripped.character.coinBalance).toBe(0);
    expect(stripped.settings.rngFrequency).toBe("off");
  });

  it("hides death endings from play data", () => {
    const worldRow = {
      ...pellsLanding.world,
      storyMode: "relationship" as const,
      endedAt: new Date(),
      endedReason: HARDCORE_DEATH_REASON,
    };
    const world = toWorldSummary(worldRow);
    const play: PlayData = {
      world,
      settings: toWorldSettings({ ...pellsLanding.world, storyMode: "relationship" }),
      undoAvailable: false,
      illustrationsEnabled: false,
      turnOptionsEnabled: false,
      sceneCastBarPortraitEnabled: false,
      scenes: [baseScene],
      hasEarlier: false,
      playRecap: null,
      protagonistName: pellsLanding.character.name,
      protagonistGoal: pellsLanding.character.goal ?? "",
      openingPremise: pellsLanding.world.worldBible.premise,
      openingSetting: pellsLanding.world.worldBible.setting,
    };
    const stripped = stripPlayDataForStoryMode(play);
    expect(stripped.world.ending).toBeNull();
    expect(stripped.scenes[0]?.roll).toBeNull();
  });
});

describe("turnRulesSettings", () => {
  it("disables dice and hardcore death checks in relationship mode", () => {
    const settings = turnRulesSettings(
      toWorldSettings({
        ...pellsLanding.world,
        storyMode: "relationship",
        consequences: "hardcore",
      }),
    );
    expect(settings.rngFrequency).toBe("off");
    expect(settings.consequences).toBe("forgiving");
  });
});
