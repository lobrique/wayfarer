import { z } from "zod";

/** How many recurring faces the story juggles — fiction only. */
export const castSizeSchema = z.enum(["tight", "balanced", "wide"]);
export type CastSize = z.infer<typeof castSizeSchema>;

/** Whose inner weather the narration favors. */
export const romancePovSchema = z.enum(["you_led", "dual_heartbeat", "ensemble_threads"]);
export type RomancePov = z.infer<typeof romancePovSchema>;

/** How far scenes roam from the player's anchor. */
export const storyScopeSchema = z.enum(["one_corner", "campus", "campus_and_town"]);
export type StoryScope = z.infer<typeof storyScopeSchema>;

export const castScopeInputSchema = z.object({
  castSize: castSizeSchema,
  pov: romancePovSchema,
  scope: storyScopeSchema,
  /** Optional note; invented fiction only (no real casts or franchises). */
  note: z.string().trim().max(200),
});
export type CastScopeInput = z.infer<typeof castScopeInputSchema>;

export const EMPTY_CAST_SCOPE: CastScopeInput = {
  castSize: "balanced",
  pov: "you_led",
  scope: "campus",
  note: "",
};

const CAST_SIZE_LINES: Record<CastSize, string> = {
  tight: "Tight cast: you plus 2–3 recurring faces; everyone else stays background.",
  balanced: "Balanced ensemble: your house, club, or class orbit — about 3–5 recurring names.",
  wide: "Wide ensemble: many named threads across houses, staff, and rumor — 5–7 recurring faces.",
};

const POV_LINES: Record<RomancePov, string> = {
  you_led: "POV: stay close to the player's choices, body language, and feelings (second person).",
  dual_heartbeat:
    "POV: balance the player's arc with one other person's inner weather shown through glances, pauses, and subtext.",
  ensemble_threads:
    "POV: weave several relationship threads; the player still drives every choice, but scenes may hand the emotional lens between trusted voices.",
};

const SCOPE_LINES: Record<StoryScope, string> = {
  one_corner: "Scope: mostly one dorm wing, studio, squad, or clubroom — deep detail over travel.",
  campus:
    "Scope: full campus — quads, halls, festivals, and the paths between; occasional off-campus only when the plot demands.",
  campus_and_town:
    "Scope: campus plus the nearby town — markets, trains, holidays, and errands that pull people off the hill.",
};

/** Suggested NPC counts for world_bible generation. */
export function castScopeNpcRange(castSize: CastSize): { min: number; max: number } {
  switch (castSize) {
    case "tight":
      return { min: 2, max: 3 };
    case "balanced":
      return { min: 3, max: 5 };
    case "wide":
      return { min: 5, max: 7 };
  }
}

/** Prompt text for world/premise generation. */
export function describeCastScope(input: CastScopeInput | undefined): string | null {
  if (!input) return null;
  const lines: string[] = [
    "Cast & scope (fiction only — invent people, do not name real actors or franchises):",
    `- ${CAST_SIZE_LINES[input.castSize]}`,
    `- ${POV_LINES[input.pov]}`,
    `- ${SCOPE_LINES[input.scope]}`,
    `- Opening scene: introduce ${castScopeNpcRange(input.castSize).min} to ${castScopeNpcRange(input.castSize).max} NPCs the player can recognize again.`,
  ];
  const note = input.note.trim();
  if (note) {
    lines.push(`- Player ensemble note: ${note}`);
  }
  return lines.join("\n");
}
