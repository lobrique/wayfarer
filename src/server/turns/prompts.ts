import "server-only";
import type { RollResult, Scene, WorldSettings } from "@/contracts";
import type { WorldBible } from "@/contracts/server";
import type { KnownFact } from "@/contracts/server";
import type { WorldRow } from "@/db/schema";
import { flawFortunePool, fortuneBalanceForTurn } from "@/server/characters/fortune";
import { modifierSources } from "@/server/rules";
import { FORWARD_LOOKING_CHOICES_RULE } from "@/server/choices/forward-looking-rule";
import { describeSettings, gameMasterPrompt } from "@/server/creation/game-master";
import type { TurnContext } from "./load";

function visibleFacts(facts: KnownFact[]) {
  return facts.filter((fact) => !fact.isSecret).map((fact) => fact.text);
}

function worldBrief(ctx: TurnContext, now: Date = new Date()): string {
  const { world, bible, character, traitNames, traitRows, npcs, inventory, factions } = ctx;
  const rollState = {
    character: {
      traits: traitRows.map((row) => ({
        name: row.name,
        type: row.type,
        rollTags: row.rollTags,
        modifier: row.modifier,
      })),
    },
    inventory,
    npcs,
    factions,
  };
  const sources = modifierSources(rollState);
  const fortuneToday = fortuneBalanceForTurn(
    character.fortunePoints,
    flawFortunePool(traitRows),
    ctx.latestScene.createdAt,
    now,
  );
  const conflictLine = world.centralConflict.trim()
    ? `Central conflict: ${world.centralConflict.trim()}\n`
    : "";
  return `World: ${world.title} (${world.genre})
Location: ${world.currentLocation}, ${world.currentTimeLabel}
Premise: ${bible.premise}
${conflictLine}Setting: ${bible.setting}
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
Traits (name [roll tags], strength +2 / flaw −2): ${
    sources.traits.length > 0
      ? sources.traits.map((t) => `${t.name} [${t.rollTags.join(", ")}]`).join("; ")
      : "none"
  }
Fortune: ${fortuneToday} point(s) today to cancel a flaw penalty (−2) on a roll (one point per flaw canceled).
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
Roll tags (pick exactly one per roll): persuasion, stealth, force, perception, knowledge, resilience.
On a roll, set rollTag to the tag that fits the check. Set traits to an array of trait names from the list whose tags include that rollTag and that clearly apply to the attempt (0–3). Fortune cancels flaw penalties server-side when points remain.
For item, npc and faction on a roll, use only names from the modifier sources list, or null.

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
List npcsInScene with every NPC physically present when the scene ends (empty if none).

If the player character dies in a Hardcore world, set ending.reason. In Forgiving worlds, death never happens.

${worldBrief(ctx)}`,
    user: `Player action: ${userAction}

Scene just shown:
${narration}

Return choices for what happens next (3 or 4, or none if ending is set).
Each choice must follow only from this scene — same people, place, and tensions already on the page. Do not invent a different situation than the narration set up.
${FORWARD_LOOKING_CHOICES_RULE}
The player action above already happened this turn; do not offer it again as a choice. Ignore any lettered or numbered option list in the narration; buttons come from this response only.
For each choice with isRisky true, set riskReason to 1–2 sentences of in-world stakes (who you might anger, what could go wrong socially or physically). No meta about dice or game rules. Set riskReason to an empty string when isRisky is false.`,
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
