import { z } from "zod";

/** Whether this romance keeps a hidden background beat from the player. */
export const twistRevealModeSchema = z.enum(["sealed", "plain_sight", "shape_hint"]);
export type TwistRevealMode = z.infer<typeof twistRevealModeSchema>;

/** When the Game Master may surface the hidden beat in narration. */
export const twistRevealEarnSchema = z.enum(["discovery_first", "relationship_gate", "late_act"]);
export type TwistRevealEarn = z.infer<typeof twistRevealEarnSchema>;

const MODE_LINES: Record<TwistRevealMode, string> = {
  sealed:
    "Seal the hidden beat: the player must earn the reveal through play. Never spoil it in summaries, teasers, or NPC facts they can see.",
  plain_sight:
    "No sealed background twist for this romance. Keep surprises in plain sight; set hiddenPlot to null even if structure allows a background plot.",
  shape_hint:
    "The player named a vague shape for the secret (see note). Invent specifics in hiddenPlot, but do not echo the note verbatim in player-visible text until the reveal is earned.",
};

const EARN_LINES: Record<TwistRevealEarn, string> = {
  discovery_first:
    "Earn the reveal through discoveries, choices, and consequences — not sudden exposition.",
  relationship_gate:
    "Tie the full reveal to relationship milestones (trust, honesty, or affection), not arbitrary turn counts.",
  late_act:
    "Hold the full reveal until a late act or major campus event; foreshadow lightly but do not unmask early.",
};

/** Prompt lines for world creation and the Game Master. */
export function describeTwistReveal(settings: {
  twistRevealMode: TwistRevealMode;
  twistRevealEarn: TwistRevealEarn;
  twistRevealNote: string;
}): string | null {
  const lines: string[] = ["Twist reveal (fiction only — invented secrets, no real people):"];
  lines.push(`- ${MODE_LINES[settings.twistRevealMode]}`);
  if (settings.twistRevealMode !== "plain_sight") {
    lines.push(`- ${EARN_LINES[settings.twistRevealEarn]}`);
  }
  const note = settings.twistRevealNote.trim();
  if (settings.twistRevealMode === "shape_hint" && note) {
    lines.push(`- Player shape hint (do not quote in visible copy): ${note}`);
  }
  if (settings.twistRevealMode === "plain_sight") return lines.join("\n");
  return lines.join("\n");
}
