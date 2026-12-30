import "server-only";
import type { CreateWorldRequest, WorldSettings } from "@/contracts";
import { mainLoveInterestSlots } from "@/server/world-data/npc-colors";

export function isMultiRomanceWorld(settings: WorldSettings): boolean {
  return settings.loveInterestMode !== "single";
}

/** Extra world_bible instructions when several romance threads are allowed. */
export function describeWorldBibleCastDiversity(request: CreateWorldRequest): string | null {
  if (!isMultiRomanceWorld(request.settings)) return null;

  const slots = mainLoveInterestSlots(request.settings.loveInterestMode);
  const interestCount =
    slots === 2
      ? "Mark exactly two NPCs with isLoveInterest set to true."
      : "Mark at least two and up to three NPCs with isLoveInterest set to true.";

  return `Multi-romance cast (required):
- ${interestCount}
- Each love interest must differ in role, background, temperament, and the private problem they carry. No duplicate job titles, houses, or family ties unless the premise demands it — then spell out clashing agendas.
- Give every recurring NPC a distinct hook: a concrete worry, deadline, rivalry, duty, or secret — not the same gossip-about-a-man or gossip-about-a-teacher beat.
- Do not invent two similar confidantes who exist only to trade rumors about the same offstage person or the same authority figure. If two people know each other, they should pull the player toward different pressures.
- Structurally differentiate the cast in this bible before the first scene: unique names, roles, and one-sentence pressures the opening can use.`;
}

const OPENING_HOOK_VARIETY = `Opening hook variety:
- Do not start every opening with "You wake" or "You stand" as the first words.
- Vary the first beat: a short setting hook (weather, sound, place), dialogue or action involving an NPC, or a brief cinematic moment — then settle into second-person present tense once the player is in the scene.
- After the hook, most sentences should address the player as "you", and the scene must end with a clear decision point.
- Keep invented fiction only: no real people, shows, or celebrities; stay within the configured heat and pairing rules.`;

/** Opening-scene guardrails for multi-romance worlds. */
export function describeOpeningSceneDiversity(settings: WorldSettings): string {
  const lines = [OPENING_HOOK_VARIETY];

  if (isMultiRomanceWorld(settings)) {
    lines.push(`Opening scene (multi-romance):
- Put the player in sensory action, not hallway gossip between two similar voices.
- If two NPCs appear, give them opposed needs or different relationships to the player. Do not reuse a "two friends discussing a guy and a professor" template.
- Surface at most one love interest clearly in the opening; let others appear through absence, message, or consequence — do not parade every interest at once.`);
  }

  return lines.join("\n\n");
}
