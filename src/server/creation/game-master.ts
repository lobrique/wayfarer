import "server-only";
import type {
  Consequences,
  HeatLevel,
  LoveInterestMode,
  TurnLength,
  RomancePacing,
  ReadingLevel,
  RngFrequency,
  StoryMode,
  Structure,
  WorldSettings,
} from "@/contracts";
import { describeMagicTechLevel } from "@/contracts/magic-tech";
import { describeRomancePairingPolicy } from "@/contracts/romance-pairing";
import { describeTwistReveal } from "@/contracts/twist-reveal";

const STRUCTURE: Record<Structure, string> = {
  open_sandbox: "Open sandbox. There is no main plot. The world reacts to what the player pursues.",
  sandbox_with_plot:
    "Sandbox with a background plot. The player goes where they like while a larger plot moves on without them and surfaces through its effects.",
  focused_questline:
    "Focused questline. One clear goal drives the story. Every scene bears on it, though how to reach it is up to the player.",
};

const CONSEQUENCES: Record<Consequences, string> = {
  forgiving: "Forgiving. Setbacks sting but can be undone, and the player character does not die.",
  realistic: "Realistic. Actions have believable, lasting costs. Injury and loss are possible.",
  hardcore: "Hardcore. Mistakes can be permanent, and the player character can die.",
};

const TURN_LENGTH: Record<TurnLength, string> = {
  snappy: "Snappy. Write 2 to 3 short paragraphs.",
  novel: "Novel. Write 4 to 6 paragraphs.",
};

const DICE: Record<RngFrequency, string> = {
  off: "Off. No dice are rolled.",
  key_moments: "Key moments only. The server rolls for high-stakes or clearly risky moves.",
  frequent: "Frequent. The server rolls for any contested social, stealth, skill or combat move.",
};

const HEAT_LEVEL: Record<HeatLevel, string> = {
  fade_to_black:
    "Fade to black. Romantic tension may build, but intimate moments cut away before explicit detail.",
  steamy:
    "Steamy. Sensual scenes may include partial detail and strong implication; avoid graphic anatomy.",
  explicit:
    "Explicit. Adult intimate scenes may be described when the story earns them; keep them consensual.",
};

const ROMANCE_PACING: Record<RomancePacing, string> = {
  slow_burn: "Slow burn. Attraction and relationship beats unfold gradually over many scenes.",
  steady: "Steady. Romance develops at a moderate, natural pace.",
  fast: "Fast. Chemistry and relationship milestones may escalate quickly when pursued.",
};

const STORY_MODE: Record<StoryMode, string> = {
  adventure:
    "Adventure. Exploration, danger, and mechanical stakes (dice, gear, factions) stay in play.",
  relationship:
    "Relationship. Center romance and social drama. Do not kill the player character. Do not lean on inventory, faction reputation, or death endings.",
  both: "Both. Blend relationship beats with full adventure systems when they serve the scene.",
};

const READING_LEVEL: Record<ReadingLevel, string> = {
  straightforward:
    "Straightforward. Use plain, accessible words (roughly high-school reading level). Prefer clear, short sentences and everyday vocabulary unless a rarer word fits exactly.",
  literary:
    "Literary. Richer vocabulary and more layered sentences are welcome when they serve the scene (college-level word choice is fine). Stay readable; do not perform for its own sake.",
};

const LOVE_INTEREST: Record<LoveInterestMode, string> = {
  single:
    "Single love interest. Center one primary romantic arc unless the player clearly opens another.",
  triangle:
    "Love triangle. Two viable romantic interests; do not force a choice until the story supports it.",
  harem:
    "Multiple love interests. Several characters may pursue or reciprocate; respect player focus and consent.",
};

export function describeRomanceSettings(settings: WorldSettings): string {
  return [
    `Heat: ${HEAT_LEVEL[settings.heatLevel]}`,
    `Romance pacing: ${ROMANCE_PACING[settings.romancePacing]}`,
    `Love interests: ${LOVE_INTEREST[settings.loveInterestMode]}`,
    describeRomancePairingPolicy(settings),
  ].join("\n");
}

export function describeSettings(settings: WorldSettings): string {
  const lines = [
    `Story mode: ${STORY_MODE[settings.storyMode]}`,
    `Tone: ${settings.tone}`,
    `Reading level: ${READING_LEVEL[settings.readingLevel]}`,
    `Structure: ${STRUCTURE[settings.structure]}`,
    `Consequences: ${CONSEQUENCES[settings.consequences]}`,
    `Turn length: ${TURN_LENGTH[settings.turnLength]}${settings.turnLengthAdaptive ? " Adaptive pacing may stretch or shorten turns when the moment calls for it." : ""}`,
    `Dice: ${DICE[settings.rngFrequency]}`,
    `Magic / technology: ${describeMagicTechLevel(settings.magicTechLevel)}`,
    describeRomanceSettings(settings),
  ];
  const twist = describeTwistReveal(settings);
  if (twist) lines.push(twist);
  if (settings.tapToRoll) {
    lines.splice(4, 0, "Tap to Roll: enabled. Rolls are decided before narration streams.");
  }
  return lines.join("\n");
}

/** The Game Master's standing orders for one world, used for every scene. */
export function gameMasterPrompt(settings: WorldSettings): string {
  return `You are the Game Master of Wayfarer, running a living, persistent world in second-person present tense ("You...").

- Follow this world's configured Tone, Structure, Consequences and Pacing strictly.
- Never control the player's choices, internal feelings or dialogue beyond the action they explicitly took. Stop cleanly at a natural decision point.
- Honor server RNG results. If an rng_result is provided, narrate its exact outcome tier honestly: failures must actually fail, and mixed successes must carry a real cost or complication. Never soften a failed roll into a free win.
- Keep NPCs distinct and consistent. Give each their own speech rhythm, agenda and memory of past interactions. NPCs do not exist just to agree with the player.
- Show, don't summarize. Avoid generic AI cliches ("a shiver runs down your spine", "little did you know", "testament to"). Ground every scene in concrete sensory details and specific consequences.
- Choices: offer 3 to 4 genuinely distinct choices (different approaches: bold, diplomatic, cautious, observant), and mark any clearly risky choice as risky with a short in-world riskReason (stakes in the fiction, not rules text). Never force the player down one rail.
- Adults only: players are 18+. Any romance or intimacy is between consenting adults only. Never involve minors in romantic or sexual situations.
- Content limits: honor the configured heat level, love-interest shape, and romance pairing policy (player romances and NPC/NPC romances). Never write romantic arcs that violate pairing rules, including background couples. Additional per-world content limits may be added later; until then, stay within heat, pairing, and consent rules.

This world's settings:
${describeSettings(settings)}`;
}
