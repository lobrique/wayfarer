import { z } from "zod";
import {
  createWorldRequestSchema,
  characterInputSchema,
  worldPresetSchema,
  worldSettingsSchema,
  type CreateWorldRequest,
  type WorldPreset,
  type WorldSettings,
} from "@/contracts";
import { presetSettings } from "./options";

export const MIN_TRAITS = 2;
export const MAX_TRAITS = 3;
export const MAX_TRAIT_LENGTH = 40;

const draftSchema = z.object({
  /** Renewed on every edit, so trying again reuses it but a changed world gets its own. */
  requestId: z.uuid(),
  preset: worldPresetSchema,
  name: z.string(),
  bio: z.string(),
  traits: characterInputSchema.shape.traits.min(0),
  hasOwnPremise: z.boolean(),
  premise: z.string(),
  /** Tone may be blank while the player types their own. */
  settings: worldSettingsSchema.extend({ tone: z.string() }),
  /** Settings the player set by hand, which a change of preset leaves alone. */
  changedSettings: z.array(worldSettingsSchema.keyof()),
});
export type Draft = z.infer<typeof draftSchema>;

const STARTING_PRESET: WorldPreset = "low_magic_frontier";

export const newDraft = (): Draft => ({
  requestId: crypto.randomUUID(),
  preset: STARTING_PRESET,
  name: "",
  bio: "",
  traits: [],
  hasOwnPremise: false,
  premise: "",
  settings: presetSettings(STARTING_PRESET),
  changedSettings: [],
});

export function editDraft(draft: Draft, changes: Partial<Omit<Draft, "requestId">>): Draft {
  return { ...draft, ...changes, requestId: crypto.randomUUID() };
}

export function choosePreset(draft: Draft, preset: WorldPreset): Draft {
  const kept = Object.fromEntries(draft.changedSettings.map((key) => [key, draft.settings[key]]));
  return editDraft(draft, { preset, settings: { ...presetSettings(preset), ...kept } });
}

export function changeSettings(draft: Draft, changes: Partial<WorldSettings>): Draft {
  const keys = worldSettingsSchema.keyof().options.filter((key) => key in changes);
  return editDraft(draft, {
    settings: { ...draft.settings, ...changes },
    changedSettings: [...new Set([...draft.changedSettings, ...keys])],
  });
}

/** Adds a trait, or removes it if it is already there. A fourth is ignored. */
export function toggleTrait(draft: Draft, trait: string): Draft {
  const text = trait.trim();
  const isSame = (other: string) => other.toLowerCase() === text.toLowerCase();
  if (draft.traits.some(isSame)) {
    return editDraft(draft, { traits: draft.traits.filter((other) => !isSame(other)) });
  }
  if (!text || draft.traits.length >= MAX_TRAITS) return draft;
  return editDraft(draft, { traits: [...draft.traits, text] });
}

export type Step = "world" | "character" | "rules";
export type Field = "premise" | "name" | "traits" | "tone";
export interface Problem {
  step: Step;
  field: Field;
  message: string;
}

/** What still needs filling in, in screen order. */
export function findProblems(draft: Draft): Problem[] {
  const problems: Problem[] = [];
  if (draft.hasOwnPremise && !draft.premise.trim()) {
    problems.push({
      step: "world",
      field: "premise",
      message: "Write a premise, or choose Surprise Me.",
    });
  }
  if (!draft.name.trim()) {
    problems.push({ step: "character", field: "name", message: "Give your character a name." });
  }
  if (draft.traits.length < MIN_TRAITS) {
    problems.push({ step: "character", field: "traits", message: "Choose 2 or 3 traits." });
  }
  if (!draft.settings.tone.trim()) {
    problems.push({ step: "rules", field: "tone", message: "Describe the tone, or pick one." });
  }
  return problems;
}

export function toRequest(draft: Draft): CreateWorldRequest {
  return createWorldRequestSchema.parse({
    requestId: draft.requestId,
    preset: draft.preset,
    character: { name: draft.name, bio: draft.bio, traits: draft.traits },
    openingPremise: draft.hasOwnPremise ? draft.premise : null,
    settings: draft.settings,
  });
}

const STORAGE_KEY = "wayfarer.new-world";

/** The draft survives a reload or the phone closing the app. Storage can be full or blocked. */
export function loadDraft(): Draft {
  try {
    const saved = draftSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
    if (saved.success) return saved.data;
  } catch {}
  return newDraft();
}

export function storeDraft(draft: Draft): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {}
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}
