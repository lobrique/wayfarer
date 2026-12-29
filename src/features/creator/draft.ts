import { z } from "zod";
import {
  createWorldRequestSchema,
  characterInputSchema,
  DEFAULT_PRONOUNS,
  pronounsSchema,
  worldPresetSchema,
  worldSettingsSchema,
  type CharacterTraitEntry,
  type CreateWorldRequest,
  type WorldPreset,
  type WorldSettings,
} from "@/contracts";
import { randomRequestId } from "@/random-request-id";
import { generateWorldTitle } from "@/world-title/generate";
import { poolTraitById, type PoolTrait } from "./trait-pools";
import { presetSettings } from "./options";

const freshTitleSeed = () => Math.floor(Math.random() * 2 ** 31);
const titleForDraft = (preset: WorldPreset, titleSeed: number) =>
  generateWorldTitle(preset, titleSeed);

export const MIN_TRAITS = 2;
export const MAX_TRAITS = 3;
export const MAX_TRAIT_LENGTH = 40;

export type SelectedTrait = CharacterTraitEntry;

const draftSchema = z.object({
  /** Renewed on every edit, so trying again reuses it but a changed world gets its own. */
  requestId: z.uuid(),
  preset: worldPresetSchema,
  name: z.string(),
  bio: z.string(),
  goal: z.string(),
  fear: z.string(),
  pronouns: pronounsSchema,
  traits: z.array(characterInputSchema.shape.traits.element).min(0),
  traitSeed: z.number().int().nonnegative(),
  title: z.string(),
  titleSeed: z.number().int().nonnegative(),
  hasOwnPremise: z.boolean(),
  premise: z.string(),
  /** Tone may be blank while the player types their own. */
  settings: worldSettingsSchema.extend({ tone: z.string() }),
  /** Settings the player set by hand, which a change of preset leaves alone. */
  changedSettings: z.array(worldSettingsSchema.keyof()),
});
export type Draft = z.infer<typeof draftSchema>;

const STARTING_PRESET: WorldPreset = "low_magic_frontier";

export const newDraft = (): Draft => {
  const titleSeed = freshTitleSeed();
  return {
    requestId: randomRequestId(),
    preset: STARTING_PRESET,
    name: "",
    bio: "",
    goal: "",
    fear: "",
    pronouns: DEFAULT_PRONOUNS,
    traits: [],
    traitSeed: Math.floor(Math.random() * 2 ** 31),
    titleSeed,
    title: titleForDraft(STARTING_PRESET, titleSeed),
    hasOwnPremise: false,
    premise: "",
    settings: presetSettings(STARTING_PRESET),
    changedSettings: [],
  };
};

export function editDraft(draft: Draft, changes: Partial<Omit<Draft, "requestId">>): Draft {
  return { ...draft, ...changes, requestId: randomRequestId() };
}

function settingsDiffFromPreset(preset: WorldPreset, settings: WorldSettings) {
  const baseline = presetSettings(preset);
  return worldSettingsSchema.keyof().options.filter((key) => settings[key] !== baseline[key]);
}

export function choosePreset(draft: Draft, preset: WorldPreset): Draft {
  const kept = Object.fromEntries(
    settingsDiffFromPreset(draft.preset, draft.settings).map((key) => [key, draft.settings[key]]),
  );
  const settings = { ...presetSettings(preset), ...kept };
  const titleSeed = freshTitleSeed();
  return editDraft(draft, {
    preset,
    settings,
    changedSettings: settingsDiffFromPreset(preset, settings),
    traits: [],
    traitSeed: Math.floor(Math.random() * 2 ** 31),
    titleSeed,
    title: titleForDraft(preset, titleSeed),
  });
}

export function reshuffleTitle(draft: Draft): Draft {
  const titleSeed = (draft.titleSeed + 1) >>> 0;
  return editDraft(draft, { titleSeed, title: titleForDraft(draft.preset, titleSeed) });
}

export function changeSettings(draft: Draft, changes: Partial<WorldSettings>): Draft {
  const settings = { ...draft.settings, ...changes };
  return editDraft(draft, {
    settings,
    changedSettings: settingsDiffFromPreset(draft.preset, settings),
  });
}

export function resetRulesToPreset(draft: Draft): Draft {
  const settings = presetSettings(draft.preset);
  return editDraft(draft, { settings, changedSettings: [] });
}

export function entryFromPool(trait: PoolTrait): SelectedTrait {
  return {
    traitId: trait.id,
    name: trait.name,
    type: trait.type,
    rollTags: [...trait.rollTags],
    modifier: trait.modifier,
    npcReaction: trait.npcReaction,
    downside: trait.downside,
    isCustom: false,
  };
}

const traitKey = (trait: { traitId: string | null; name: string }) =>
  trait.traitId ?? trait.name.toLowerCase();

/** Adds a trait, or removes it if it is already selected. A fourth pick is ignored. */
export function toggleTrait(draft: Draft, trait: PoolTrait | SelectedTrait): Draft {
  const entry = "modifier" in trait && "isCustom" in trait ? trait : entryFromPool(trait);
  const key = traitKey(entry);
  const existing = draft.traits.find((other) => traitKey(other) === key);
  if (existing) {
    return editDraft(draft, { traits: draft.traits.filter((other) => traitKey(other) !== key) });
  }
  if (draft.traits.length >= MAX_TRAITS) return draft;
  return editDraft(draft, { traits: [...draft.traits, entry] });
}

export function reshuffleTraits(draft: Draft): Draft {
  return editDraft(draft, { traitSeed: (draft.traitSeed + 1) >>> 0 });
}

export function acceptCustomTrait(draft: Draft, trait: SelectedTrait): Draft {
  const without = draft.traits.filter((other) => !other.isCustom);
  if (without.length >= MAX_TRAITS) return draft;
  return editDraft(draft, { traits: [...without, trait] });
}

export function replaceCustomTrait(
  draft: Draft,
  previousName: string,
  trait: SelectedTrait,
): Draft {
  const key = previousName.toLowerCase();
  return editDraft(draft, {
    traits: draft.traits.map((other) =>
      other.isCustom && other.name.toLowerCase() === key ? trait : other,
    ),
  });
}

export function poolTraitsInDraft(draft: Draft): PoolTrait[] {
  return draft.traits
    .map((trait) => (trait.traitId ? poolTraitById(trait.traitId) : undefined))
    .filter((trait): trait is PoolTrait => trait !== undefined);
}

export type Step = "world" | "character" | "rules";
export type Field =
  "premise" | "title" | "name" | "traits" | "tone" | "pronouns" | "goal" | "fear" | "bio";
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
  if (!draft.title.trim()) {
    problems.push({ step: "world", field: "title", message: "Give your world a title." });
  }
  if (!draft.name.trim()) {
    problems.push({ step: "character", field: "name", message: "Give your character a name." });
  }
  if (draft.traits.length < MIN_TRAITS) {
    problems.push({ step: "character", field: "traits", message: "Choose 2 or 3 traits." });
  }
  if (draft.pronouns.kind === "custom" && !draft.pronouns.value.trim()) {
    problems.push({
      step: "character",
      field: "pronouns",
      message: "Enter pronouns or pick a preset.",
    });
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
    title: draft.title,
    titleSeed: draft.titleSeed,
    character: {
      name: draft.name,
      bio: draft.bio,
      goal: draft.goal,
      fear: draft.fear,
      pronouns: draft.pronouns,
      traits: draft.traits,
    },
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
