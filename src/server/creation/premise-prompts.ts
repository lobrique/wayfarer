import "server-only";
import type {
  GeneratePremisePolishRequest,
  GeneratePremisePreviewRequest,
  PremiseHookType,
} from "@/contracts";
import { describeCastScope, describeInspiredBy, describeSharedCoop } from "@/contracts";
import type { Structure } from "@/contracts/settings";
import { describeRomanceSettings, describeSettings } from "./game-master";

const STRUCTURE_CONFLICT: Record<Structure, string> = {
  open_sandbox:
    "The premise should open a vivid situation the player can wander from. No single quest goal; tension is social or situational.",
  sandbox_with_plot:
    "The premise should name a surface situation while hinting that something larger is moving underneath.",
  focused_questline:
    "The premise must state a clear, actionable goal the player already cares about. The central conflict should point at that goal.",
};

function characterBlurb(
  request: GeneratePremisePreviewRequest | GeneratePremisePolishRequest,
): string {
  const { character } = request;
  const lines = [`Name: ${character.name}`];
  if (character.bio.trim()) lines.push(`Background: ${character.bio.trim()}`);
  if (character.goal.trim()) lines.push(`Goal: ${character.goal.trim()}`);
  if (character.fear.trim()) lines.push(`Fear: ${character.fear.trim()}`);
  return lines.join("\n");
}

function sharedContext(
  request: GeneratePremisePreviewRequest | GeneratePremisePolishRequest,
  branchWorldLine?: string | null,
): string {
  const { settings, preset, seed } = request;
  const inspired = describeInspiredBy(request.inspiredBy);
  const branch = branchWorldLine ?? null;
  const castScope = describeCastScope(request.castScope);
  const sharedCoop = describeSharedCoop(request.sharedCoop);
  return [
    `World preset id: ${preset}`,
    `Reroll seed: ${seed}`,
    `World settings:\n${describeSettings(settings)}`,
    inspired,
    branch,
    castScope,
    sharedCoop,
    `Structure note: ${STRUCTURE_CONFLICT[settings.structure]}`,
    describeRomanceSettings(settings),
    `Player character:\n${characterBlurb(request)}`,
  ]
    .filter((line): line is string => Boolean(line))
    .join("\n\n");
}

export function premisePreviewPrompt(
  request: GeneratePremisePreviewRequest,
  branchWorldLine?: string | null,
  tripleSlot?: {
    optionIndex: number;
    hookType: PremiseHookType;
    takenHookTypes: PremiseHookType[];
  },
) {
  const triple = request.variant === "triple";
  const variantLine = tripleSlot
    ? `Preview variant: triple\nTriple option ${tripleSlot.optionIndex + 1} of 3, hookType: ${tripleSlot.hookType}\nAlready used hook types: ${tripleSlot.takenHookTypes.join(", ") || "(none)"}`
    : `Preview variant: ${request.variant}`;
  return {
    system: `You invent opening premises for Wayfarer, a second-person interactive romance-friendly story game.

Rules:
- Fiction only: invented places and people, safe for a public portfolio demo (fade-to-black intimacy unless heat is explicit).
- Adults 18+ only; no minors in romantic or sexual situations.
- Match the preset, tone, structure, and romance settings.
- ${STRUCTURE_CONFLICT[request.settings.structure]}
- Each premise is 2 to 4 sentences, second person optional in the text but concrete and specific.
- Avoid chosen ones, amnesia, and prophecy clichés.
- Return JSON only.${
      tripleSlot
        ? `
- Return one option object with hookType (must be ${tripleSlot.hookType}), label, premise, and centralConflict (one sentence).`
        : triple
          ? `
- Return exactly three distinct options. Each needs hookType, label, premise, and centralConflict (one sentence).`
          : `
- Return one surprise premise with centralConflict (one sentence) and hookType.`
    }`,
    user: `${variantLine}\n\n${sharedContext(request, branchWorldLine)}`,
  };
}

export function premisePolishPrompt(
  request: GeneratePremisePolishRequest,
  branchWorldLine?: string | null,
) {
  return {
    system: `You polish a player's opening premise for Wayfarer.

Keep their intent and facts. Tighten prose, add one vivid detail, and align with structure and romance settings.
${STRUCTURE_CONFLICT[request.settings.structure]}
Do not add a hidden plot reveal. Max length similar to input. Fiction only. Return JSON only.`,
    user: `${sharedContext(request, branchWorldLine)}

Player's draft premise:
${request.draftPremise}`,
  };
}
