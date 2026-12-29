import { z } from "zod";
import type { WorldPreset } from "./settings";

/** Academy presets eligible as branch sources (guided romance only). */
export const ACADEMY_BRANCH_PRESET_IDS = [
  "starlight_academy",
  "rose_hall_university",
  "arcane_collegium",
  "fake_dating_semester",
  "shogun_academy",
  "academy_of_houses",
] as const satisfies readonly WorldPreset[];

const academyBranchPresetSchema = z.enum(ACADEMY_BRANCH_PRESET_IDS);

export function isAcademyBranchPreset(preset: WorldPreset): boolean {
  return academyBranchPresetSchema.safeParse(preset).success;
}

export const branchWorldModeSchema = z.enum(["fresh", "fork"]);
export type BranchWorldMode = z.infer<typeof branchWorldModeSchema>;

/** Fiction what-if lenses when forking a saved academy — no real franchises. */
export const branchWhatIfSchema = z.enum([
  "new_term",
  "rival_circle",
  "scandal_echo",
  "festival_shift",
  "transfer_arrival",
  "mentor_change",
]);
export type BranchWhatIf = z.infer<typeof branchWhatIfSchema>;

export const branchWorldInputSchema = z.object({
  mode: branchWorldModeSchema,
  /** Set when mode is fork; must be an academy world the player owns. */
  sourceWorldId: z.uuid().nullable(),
  whatIf: branchWhatIfSchema.nullable(),
  /** Optional divergence note; invented fiction only. */
  note: z.string().trim().max(200),
});
export type BranchWorldInput = z.infer<typeof branchWorldInputSchema>;

export const EMPTY_BRANCH_WORLD: BranchWorldInput = {
  mode: "fresh",
  sourceWorldId: null,
  whatIf: null,
  note: "",
};

/** Public library fields safe to cite when branching (no hidden plot). */
export type BranchWorldSourceSummary = {
  title: string;
  preset: WorldPreset;
  genre: string;
  centralConflict: string;
  lastTeaser: string;
  characterName: string | null;
};

const WHAT_IF_LINES: Record<BranchWhatIf, string> = {
  new_term:
    "New term: same campus spirit, but rituals, gossip, and rivalries start from a clean slate.",
  rival_circle: "Rival circle: you enter a different house, club, or ranked circle than before.",
  scandal_echo: "Scandal echo: last term's rumor returns louder, with new witnesses.",
  festival_shift: "Festival shift: the big dance, duel, or exam week lands under different rules.",
  transfer_arrival: "Transfer arrival: an outsider reshuffles who sits where at the table.",
  mentor_change: "Mentor change: a trusted teacher or patron is gone, replaced, or exposed.",
};

export function describeBranchWorld(
  input: BranchWorldInput | undefined,
  source: BranchWorldSourceSummary | null,
): string | null {
  if (!input || input.mode !== "fork" || !source) return null;
  if (!isAcademyBranchPreset(source.preset)) return null;

  const lines: string[] = [
    "Branch world (what-if fork — same fictional academy DNA, not a sequel script):",
    `- Source world title (player library): ${source.title}`,
    `- Template: ${source.preset.replaceAll("_", " ")} (${source.genre})`,
    `- Prior central conflict (player-visible): ${source.centralConflict}`,
    `- Where that story left off (teaser only): ${source.lastTeaser}`,
  ];
  if (source.characterName) {
    lines.push(
      `- Prior protagonist name (do not reuse unless the player reuses them in this draft): ${source.characterName}`,
    );
  }
  if (input.whatIf) {
    lines.push(`- What-if lens: ${WHAT_IF_LINES[input.whatIf]}`);
  }
  const note = input.note.trim();
  if (note) {
    lines.push(`- Player divergence note (fiction only): ${note}`);
  }
  lines.push(
    "- Invent a new cast and opening; reuse mood and campus texture, not the same secrets or plot beats.",
  );
  return lines.join("\n");
}
