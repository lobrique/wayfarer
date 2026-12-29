import "server-only";
import type {
  DrawerData,
  PlayData,
  Scene,
  StateChange,
  StoryMode,
  WorldSettings,
  WorldSummary,
} from "@/contracts";
import { HARDCORE_DEATH_REASON } from "@/server/rules/consequences";

export function adventureSystemsEnabled(storyMode: StoryMode): boolean {
  return storyMode !== "relationship";
}

/** Settings for server dice and death rules during a turn. */
export function turnRulesSettings(settings: WorldSettings): WorldSettings {
  if (adventureSystemsEnabled(settings.storyMode)) return settings;
  return { ...settings, rngFrequency: "off", consequences: "forgiving" };
}

export function isDeathEndingReason(reason: string): boolean {
  const normalized = reason.trim().toLowerCase();
  if (!normalized) return false;
  if (normalized === HARDCORE_DEATH_REASON.toLowerCase()) return true;
  return (
    /\bdid not survive\b/.test(normalized) ||
    /\byou died\b/.test(normalized) ||
    /\bcharacter died\b/.test(normalized) ||
    /\bkilled\b/.test(normalized)
  );
}

function stripAdventureChange(change: StateChange): StateChange | null {
  switch (change.kind) {
    case "item_gained":
    case "item_lost":
    case "faction_met":
    case "reputation":
    case "coin":
    case "world_ended":
      return null;
    default:
      return change;
  }
}

export function stripWorldSummaryForStoryMode(
  world: WorldSummary,
  storyMode: StoryMode,
): WorldSummary {
  if (adventureSystemsEnabled(storyMode)) return world;
  const ending = world.ending && isDeathEndingReason(world.ending.reason) ? null : world.ending;
  return { ...world, ending };
}

export function stripSceneForStoryMode(scene: Scene, storyMode: StoryMode): Scene {
  if (adventureSystemsEnabled(storyMode)) return scene;
  const changes = scene.changes
    .map(stripAdventureChange)
    .filter((change): change is StateChange => change !== null);
  return { ...scene, roll: null, changes };
}

export function stripPlayDataForStoryMode(data: PlayData): PlayData {
  if (adventureSystemsEnabled(data.world.storyMode)) return data;
  return {
    ...data,
    world: stripWorldSummaryForStoryMode(data.world, data.world.storyMode),
    settings: { ...data.settings, rngFrequency: "off" },
    scenes: data.scenes.map((scene) => stripSceneForStoryMode(scene, data.world.storyMode)),
  };
}

export function stripDrawerDataForStoryMode(data: DrawerData): DrawerData {
  if (adventureSystemsEnabled(data.world.storyMode)) return data;
  return {
    ...data,
    inventory: [],
    factions: [],
    character: { ...data.character, fortunePoints: 0, coinBalance: 0 },
    settings: { ...data.settings, rngFrequency: "off" },
  };
}
