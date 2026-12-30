import type { Faction, Npc, Scene, WorldSettings, WorldSummary } from "@/contracts";
import { resolveNpcFactionStanding } from "./npc-faction-standing";
import { describeSetting } from "./setting-options";

const RECENT_TURN_LIMIT = 7;
const NARRATION_TRUNC = 200;
const ACTION_TRUNC = 160;

export interface StoryQualityBundleInput {
  world: Pick<
    WorldSummary,
    | "title"
    | "preset"
    | "genre"
    | "turnCount"
    | "currentLocation"
    | "currentTimeLabel"
    | "centralConflict"
  >;
  settings: Pick<
    WorldSettings,
    | "storyMode"
    | "structure"
    | "consequences"
    | "romancePacing"
    | "loveInterestMode"
    | "heatLevel"
    | "turnLength"
    | "tone"
    | "modelUsageStop"
  >;
  storySoFar: string;
  npcs: Npc[];
  factions: readonly Faction[];
  recentScenes: Scene[];
  testerNotes?: string;
}

function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function hostileTrustLabel(npc: Npc): string | null {
  const label = npc.relationshipLabel.trim().toLowerCase();
  if (label.includes("enemy") || label.includes("hostile") || label.includes("foe")) {
    return npc.relationshipLabel;
  }
  if (npc.relationshipScore <= -7) return npc.relationshipLabel || "Hostile trust";
  return null;
}

function formatNpcLine(npc: Npc, factions: readonly Faction[]): string {
  const parts = [`- **${npc.name}** — ${npc.role}`];
  parts.push(`trust: ${npc.relationshipLabel}`);
  const hostile = hostileTrustLabel(npc);
  if (hostile && hostile !== npc.relationshipLabel) parts.push(`hostile: ${hostile}`);
  const faction = resolveNpcFactionStanding(
    { factionName: npc.factionName, role: npc.role, knownFacts: [] },
    factions,
  );
  if (faction) {
    parts.push(`faction: ${faction.factionName} (${faction.standingLabel})`);
  }
  if (npc.inScene && npc.isActive) parts.push("in latest scene: yes");
  return parts.join("; ");
}

function formatTurn(scene: Scene): string {
  const lines = [`### Turn ${scene.turnNumber}`];
  if (scene.turnNumber === 0) {
    lines.push(truncate(scene.narrativeText, NARRATION_TRUNC));
    return lines.join("\n");
  }
  if (scene.userAction?.trim()) {
    lines.push(`Action: ${truncate(scene.userAction, ACTION_TRUNC)}`);
  }
  const narration = truncate(scene.narrativeText, NARRATION_TRUNC);
  if (narration) lines.push(narration);
  else if (scene.choices.length === 1) {
    lines.push(`(Chose: ${truncate(scene.choices[0]!.text, ACTION_TRUNC)})`);
  }
  return lines.join("\n");
}

/** Clipboard-safe recap for coordinator quality review (no secrets). */
export function buildStoryQualityBundle(input: StoryQualityBundleInput): string {
  const { world, settings } = input;
  const lines: string[] = [
    "# Wayfarer story quality bundle",
    "",
    "## World",
    `- Title: ${world.title}`,
    `- Preset: ${world.preset}`,
    `- Genre: ${world.genre}`,
    `- Turn count: ${world.turnCount}`,
    `- Location: ${world.currentLocation}`,
    `- Time: ${world.currentTimeLabel}`,
    "",
    "## Rules",
    `- Story mode: ${describeSetting("storyMode", settings as WorldSettings)}`,
    `- Structure: ${describeSetting("structure", settings as WorldSettings)}`,
    `- Consequences: ${describeSetting("consequences", settings as WorldSettings)}`,
    `- Romance pacing: ${describeSetting("romancePacing", settings as WorldSettings)}`,
    `- Love interests: ${describeSetting("loveInterestMode", settings as WorldSettings)}`,
    `- Heat: ${describeSetting("heatLevel", settings as WorldSettings)}`,
    `- Turn length: ${describeSetting("turnLength", settings as WorldSettings)}`,
    `- Tone: ${settings.tone.trim()}`,
    `- Model usage: ${describeSetting("modelUsageStop", settings as WorldSettings)}`,
  ];

  const conflict = world.centralConflict.trim();
  if (conflict) {
    lines.push("", "## Central conflict", conflict);
  }

  const summary = input.storySoFar.trim();
  if (summary) {
    lines.push("", "## Rolling summary", summary);
  }

  lines.push("", "## People");
  if (input.npcs.length === 0) {
    lines.push("(none yet)");
  } else {
    for (const npc of input.npcs) {
      lines.push(formatNpcLine(npc, input.factions));
    }
  }

  const recent = input.recentScenes.slice(-RECENT_TURN_LIMIT);
  lines.push("", "## Recent turns");
  if (recent.length === 0) {
    lines.push("(no turns yet)");
  } else {
    for (const scene of recent) {
      lines.push("", formatTurn(scene));
    }
  }

  const notes = input.testerNotes?.trim();
  if (notes) {
    lines.push("", "## Tester notes", notes);
  }

  return `${lines.join("\n").trim()}\n`;
}
