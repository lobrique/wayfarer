import type { PremiseHookType, WorldPreset } from "@/contracts";
import type { Structure } from "@/contracts/settings";

export interface RolledPremise {
  premise: string;
  centralConflict: string;
  hookType: PremiseHookType;
  label: string;
}

type TableRow = { hookType: PremiseHookType; label: string; premise: string; conflict: string };

const HOOK_TABLE: readonly TableRow[] = [
  {
    hookType: "outsider_arrival",
    label: "Late Arrival",
    premise:
      "You reach campus after the gates close, with only a borrowed coat and a name misspelled on the roster.",
    conflict: "You must prove you belong before the week’s alliances harden without you.",
  },
  {
    hookType: "rivalry_spark",
    label: "Shared Desk",
    premise:
      "Your new rival sits close enough to comment on every answer you give, and the professor paired you anyway.",
    conflict: "Pride and grades pull against a pull you did not plan for.",
  },
  {
    hookType: "forbidden_pull",
    label: "Off-Limits",
    premise:
      "The one person you were warned about keeps crossing your path at the worst innocent moments.",
    conflict: "Rules and reputation stand between you and an honesty neither of you asked for.",
  },
  {
    hookType: "fake_front",
    label: "Borrowed Story",
    premise:
      "A harmless lie about your plans snowballs, and someone attractive offers to help you keep it straight.",
    conflict: "The act gets easier while the truth gets harder to time right.",
  },
  {
    hookType: "quiet_pact",
    label: "Small Accord",
    premise:
      "You and a stranger trade favors after a mishap neither wants reported, sealing it with a whispered promise.",
    conflict: "Each favor asks a little more than the last, and feelings are the hidden currency.",
  },
  {
    hookType: "duty_vs_heart",
    label: "Held Post",
    premise:
      "A duty you already accepted collides with a private invitation that could ruin both if mishandled.",
    conflict: "Loyalty and desire want the same hours on your calendar.",
  },
  {
    hookType: "second_chance",
    label: "Old Thread",
    premise:
      "Someone from a season you tried to forget is back, calmer and closer than the memory you kept.",
    conflict: "Forgiveness and fear bargain for the first word between you.",
  },
];

const PRESET_FLAVOR: Partial<Record<WorldPreset, { prefix: string; conflictTail: string }>> = {
  low_magic_frontier: {
    prefix: "On the frontier, ",
    conflictTail: " before winter closes the pass.",
  },
  cyberpunk_noir: {
    prefix: "Under neon rain, ",
    conflictTail: " before corporate counsel rewrites the evidence.",
  },
  deep_space_drift: {
    prefix: "Aboard a tired ship, ",
    conflictTail: " before life support rationing turns neighbors into rivals.",
  },
  starlight_academy: {
    prefix: "At the academy, ",
    conflictTail: " before midterms cement the cliques.",
  },
  arcane_collegium: {
    prefix: "In the collegium halls, ",
    conflictTail: " before the exam circle binds your familiar.",
  },
  qa_anime_courtyard: {
    prefix: "In the sunny courtyard, ",
    conflictTail: " before the festival seating chart makes everything obvious.",
  },
};

const STRUCTURE_TWIST: Record<Structure, (conflict: string) => string> = {
  open_sandbox: (c) => c,
  sandbox_with_plot: (c) => `${c} Something larger stirs just out of sight.`,
  focused_questline: (c) => `${c} One clear goal already pins you in place.`,
};

/** Deterministic tables roll for premise preview without a model call. */
export function rollForItPremise(
  preset: WorldPreset,
  structure: Structure,
  seed: number,
  characterName: string,
): RolledPremise {
  const row = HOOK_TABLE[(seed + characterName.length) % HOOK_TABLE.length]!;
  const flavor = PRESET_FLAVOR[preset];
  const premiseBody = row.premise;
  const premise = flavor
    ? `${flavor.prefix}${premiseBody.charAt(0).toLowerCase()}${premiseBody.slice(1)}`
    : premiseBody;
  const conflictBase = row.conflict + (flavor?.conflictTail ?? "");
  const centralConflict = STRUCTURE_TWIST[structure](conflictBase);
  return {
    hookType: row.hookType,
    label: row.label,
    premise,
    centralConflict,
  };
}
