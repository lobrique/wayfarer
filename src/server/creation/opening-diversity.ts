import "server-only";
import type { CreateWorldRequest, WorldPreset, WorldSettings } from "@/contracts";
import { mainLoveInterestSlots } from "@/server/world-data/npc-colors";

export function isMultiRomanceWorld(settings: WorldSettings): boolean {
  return settings.loveInterestMode !== "single";
}

const WORLD_BIBLE_CAST_NAMING = `Cast naming (required):
- Give every NPC a distinct given name. No two cast members share a first name, obvious nickname, or near-homophone (for example "Lin" and "Lynn").
- Vary rhythm and length across the cast so names do not blur when read aloud. Avoid clusters of one-syllable names or the same ending sound across love interests.
- Use surnames, house names, or honorifics where the premise expects them (school, court, crew, guild). Recurring people should be identifiable at a glance.
- Let naming flavor follow the premise and setting (region, era, institution) with variety across people who share a place — no stereotypes, caricature, or "exotic" window dressing.`;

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
${WORLD_BIBLE_CAST_NAMING}
- Do not default to pairs of similar short names for NPCs who only gossip about the same offstage crush or authority figure. If two people share a scene, their names should sound as different as the pressures they bring.
- Give every recurring NPC a distinct hook: a concrete worry, deadline, rivalry, duty, or secret — not the same gossip-about-a-man or gossip-about-a-teacher beat.
- Do not invent two similar confidantes who exist only to trade rumors about the same offstage person or the same authority figure. If two people know each other, they should pull the player toward different pressures.
- Structurally differentiate the cast in this bible before the first scene: unique names, roles, and one-sentence pressures the opening can use.`;
}

const OPENING_HOOK_VARIETY = `Opening hook variety:
- Do not start every opening with "You wake" or "You stand" as the first words.
- Vary the first beat: a short setting hook (weather, sound, place), dialogue or action involving an NPC, or a brief cinematic moment — then settle into second-person present tense once the player is in the scene.
- After the hook, most sentences should address the player as "you", and the scene must end with a clear decision point.
- Keep invented fiction only: no real people, shows, or celebrities; stay within the configured heat and pairing rules.`;

const OPENING_NAME_USE = `Opening names:
- Use each NPC's exact full name from the People list when they appear. Do not invent new nicknames that could be confused with another cast member.
- If two NPCs speak, make their names and voices easy to tell apart; do not leave them as interchangeable "she" and "her friend" with the same cadence.`;

const PRESET_OPENING_GUARDRAILS: Partial<Record<WorldPreset, string>> = {
  qa_anime_courtyard: `Preset opening (anime courtyard benchmark):
- Stage the first beat in the boarding academy's open courtyard in clear daytime — classmates, light comedy, romantic rivalry in the air.
- Do not default to a dorm-room hangover, waking in bed, or "sleep it off" framing unless the locked premise explicitly requires it.
- Stay aligned with the courtyard / campus premise; the player should be present and alert among school life, not recovering from an unrelated night elsewhere.`,
};

/** Opening-scene guardrails for multi-romance worlds. */
export function describeOpeningSceneDiversity(
  settings: WorldSettings,
  preset: WorldPreset = "custom",
): string {
  const lines = [OPENING_HOOK_VARIETY, OPENING_NAME_USE];
  const presetBlock = PRESET_OPENING_GUARDRAILS[preset];
  if (presetBlock) lines.push(presetBlock);

  if (isMultiRomanceWorld(settings)) {
    lines.push(`Opening scene (multi-romance):
- Put the player in sensory action, not hallway gossip between two similar voices.
- If two NPCs appear, give them opposed needs or different relationships to the player. Do not reuse a "two friends discussing a guy and a professor" template.
- Surface at most one love interest clearly in the opening; let others appear through absence, message, or consequence — do not parade every interest at once.
- Do not introduce offstage romantic interests or rivals who are only named in passing with a sound-alike name to someone already in the People list.`);
  }

  return lines.join("\n\n");
}
