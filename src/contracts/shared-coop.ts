import { z } from "zod";

/** How two people share one guided romance — fiction only; no real names. */
export const sharedCoopModeSchema = z.enum(["solo", "pass_and_play", "partner_libraries"]);
export type SharedCoopMode = z.infer<typeof sharedCoopModeSchema>;

export const sharedCoopInputSchema = z.object({
  mode: sharedCoopModeSchema,
  /** Fiction name for the co-player when passing one device; empty when solo. */
  coPlayerName: z.string().trim().max(60),
  /** Optional vibe for the co-player; invented people only. */
  coPlayerNote: z.string().trim().max(200),
  /** How you hand off the phone; optional player-facing cue. */
  handoffNote: z.string().trim().max(200),
});
export type SharedCoopInput = z.infer<typeof sharedCoopInputSchema>;

export const EMPTY_SHARED_COOP: SharedCoopInput = {
  mode: "solo",
  coPlayerName: "",
  coPlayerNote: "",
  handoffNote: "",
};

const MODE_LINES: Record<SharedCoopMode, string> = {
  solo: "Solo library: one player drives every turn in their signed-in library.",
  pass_and_play:
    "Pass-and-play co-op: two people share one phone. Alternate who chooses; end scenes on clear handoff beats so the next player knows it is their turn.",
  partner_libraries:
    "Partner library co-op: the same opening is placed in both Primary and Partner passcode libraries. Each person resumes from their own copy; talk through scenes or play in parallel fiction.",
};

/** Prompt text for world/premise/opening generation. */
export function describeSharedCoop(input: SharedCoopInput | undefined): string | null {
  if (!input || input.mode === "solo") return null;
  const lines: string[] = [
    "Shared co-op (fiction only — invent co-players, not real people):",
    `- ${MODE_LINES[input.mode]}`,
  ];
  if (input.mode === "pass_and_play") {
    const name = input.coPlayerName.trim();
    if (name) {
      lines.push(`- Co-player protagonist name (alternate with the main character): ${name}`);
    }
    const note = input.coPlayerNote.trim();
    if (note) {
      lines.push(`- Co-player note: ${note}`);
    }
    const handoff = input.handoffNote.trim();
    if (handoff) {
      lines.push(`- Handoff cue the table agreed on: ${handoff}`);
    }
    lines.push(
      "- Opening and early scenes: make the co-player present in dialogue or subtext; leave obvious pause points where control can switch.",
    );
  }
  if (input.mode === "partner_libraries") {
    lines.push(
      "- Write an opening that works no matter which library account taps first; avoid secrets tied to only one passcode session.",
    );
  }
  return lines.join("\n");
}
