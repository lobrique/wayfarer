import "server-only";
import type { RollResult, Scene, WorldSettings } from "@/contracts";
import type { WorldBible } from "@/contracts/server";
import type { KnownFact } from "@/contracts/server";
import type { WorldRow } from "@/db/schema";
import { modifierSources } from "@/server/rules";
import { describeSettings, gameMasterPrompt } from "@/server/creation/game-master";
import type { TurnContext } from "./load";

function visibleFacts(facts: KnownFact[]) {
  return facts.filter((fact) => !fact.isSecret).map((fact) => fact.text);
}

function worldBrief(ctx: TurnContext): string {
  const { world, bible, character, traitNames, npcs, inventory, factions } = ctx;
  const rollState = {
    character: { traits: traitNames },
    inventory,
    npcs,
    factions,
  };
  const sources = modifierSources(rollState);
  return `World: ${world.title} (${world.genre})
Location: ${world.currentLocation}, ${world.currentTimeLabel}
Premise: ${bible.premise}
Setting: ${bible.setting}
Rules:
${bible.rules.map((rule) => `- ${rule}`).join("\n")}

Story so far:
${world.rollingSummary || "Nothing yet."}

Player character: ${character.name} (${character.pronouns})
Traits: ${traitNames.join(", ") || "None"}
Goal: ${character.goal || "Not stated"}
Fear: ${character.fear || "Not stated"}
Condition: ${character.currentStatus}
Carrying: ${inventory.map((item) => `${item.name} (${item.quantity})`).join(", ") || "Nothing"}

People:
${npcs
  .map((npc) => {
    const known = visibleFacts(npc.knownFacts);
    return `- ${npc.name}, ${npc.role}. ${npc.relationshipLabel}. ${known.join(" ")}`.trim();
  })
  .join("\n")}
Groups:
${factions
  .map((faction) => `- ${faction.name}: ${faction.standingLabel}. ${faction.notes}`.trim())
  .join("\n")}

Modifier sources the dice rules may use (use exact names only):
Traits: ${sources.traits.join(", ") || "none"}
Key items: ${sources.items.join(", ") || "none"}
NPCs present: ${sources.npcs.join(", ") || "none"}
Factions: ${sources.factions.join(", ") || "none"}`;
}

function sceneHistory(recentScenes: Scene[]): string {
  return recentScenes
    .map((scene) => {
      const action = scene.userAction ? `Player: ${scene.userAction}\n` : "";
      const roll = scene.roll
        ? `Roll: d20 ${scene.roll.d20} + modifiers = ${scene.roll.total} vs DC ${scene.roll.dc} (${scene.roll.tier})\n`
        : "";
      return `Turn ${scene.turnNumber}\n${action}${roll}${scene.narrativeText}`;
    })
    .join("\n\n---\n\n");
}

export function actionCheckPrompt(ctx: TurnContext, userAction: string, settings: WorldSettings) {
  return {
    system: `${gameMasterPrompt(settings)}

You classify the player's next action. Return JSON only.

Dice: ${describeSettings(settings)
      .split("\n")
      .find((line) => line.startsWith("Dice:"))}
When rng_frequency is off, roll must be null. When key_moments, roll only for isKeyMoment actions. When frequent, roll for any contested social, stealth, skill or combat action.

Only these DC values: 10 (easy), 13 (moderate), 16 (hard), 19 (extreme).
For trait, item, npc and faction on a roll, use only names from the modifier sources list, or null.

${worldBrief(ctx)}`,
    user: `Recent scenes:\n${sceneHistory(ctx.recentScenes)}\n\nPlayer's action now: ${userAction}`,
  };
}

export function narrationPrompt(
  ctx: TurnContext,
  userAction: string,
  roll: RollResult | null,
  settings: WorldSettings,
) {
  const rollBlock = roll
    ? `Server RNG (narrate this outcome honestly, tier ${roll.tier}):
Attempt: ${roll.attempt}
d20: ${roll.d20}, modifiers: ${roll.modifiers.map((m) => `${m.label} ${m.value >= 0 ? "+" : ""}${m.value}`).join(", ") || "none"}
Total: ${roll.total} vs DC ${roll.dc}`
    : "No roll this turn.";

  return {
    system: `${gameMasterPrompt(settings)}

${worldBrief(ctx)}`,
    user: `Recent scenes:\n${sceneHistory(ctx.recentScenes)}

Player action: ${userAction}
${rollBlock}

Write the next scene in plain paragraphs separated by blank lines. Stop at a decision point. Do not list choices.`,
  };
}

export function sceneOutcomePrompt(
  ctx: TurnContext,
  userAction: string,
  narration: string,
  settings: WorldSettings,
) {
  return {
    system: `${gameMasterPrompt(settings)}

Extract structured state changes from the finished scene. NPC, item and faction names must match existing ones or be new additions. Score deltas are changes, not totals.

If the player character dies in a Hardcore world, set ending.reason. In Forgiving worlds, death never happens.

${worldBrief(ctx)}`,
    user: `Player action: ${userAction}

Scene just shown:
${narration}

Return choices for what happens next (3 or 4, or none if ending is set).`,
  };
}

export function summaryPrompt(
  world: WorldRow,
  bible: WorldBible,
  recentScenes: Scene[],
  previousSummary: string,
) {
  return {
    system: `Compress recent story progress into a concise "story so far" for the player. Second person, past tense. No hidden plot, no secrets, no spoilers ahead. Under 1200 characters.`,
    user: `World: ${world.title}
Rules: ${bible.rules.join("; ")}

Previous summary:
${previousSummary || "Nothing yet."}

Scenes to compress (last ${recentScenes.length} turns):
${sceneHistory(recentScenes)}

Write the new rolling summary only.`,
  };
}
