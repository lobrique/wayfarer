import { z } from "zod";
import {
  createWorldRequestSchema,
  characterInputSchema,
  DEFAULT_PRONOUNS,
  premiseHookTypeSchema,
  premiseModeSchema,
  pronounsSchema,
  worldPresetSchema,
  worldSettingsSchema,
  type CharacterTraitEntry,
  type CreateWorldRequest,
  type GeneratePremisePolishRequest,
  type GeneratePremisePreviewRequest,
  type PremiseHookType,
  type PremiseMode,
  type WorldPreset,
  type WorldSettings,
  EMPTY_BRANCH_WORLD,
  EMPTY_CAST_SCOPE,
  EMPTY_INSPIRED_BY,
  EMPTY_SHARED_COOP,
  branchWorldInputSchema,
  castScopeInputSchema,
  inspiredByInputSchema,
  sharedCoopInputSchema,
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
  premiseMode: premiseModeSchema,
  premise: z.string(),
  premiseHookType: premiseHookTypeSchema.nullable(),
  centralConflict: z.string(),
  premisePreviewSeed: z.number().int().nonnegative(),
  /** Tone may be blank while the player types their own. */
  settings: worldSettingsSchema.extend({ tone: z.string() }),
  /** Settings the player set by hand, which a change of preset leaves alone. */
  changedSettings: z.array(worldSettingsSchema.keyof()),
  inspiredBy: inspiredByInputSchema,
  branchWorld: branchWorldInputSchema,
  castScope: castScopeInputSchema,
  sharedCoop: sharedCoopInputSchema,
});
export type Draft = z.infer<typeof draftSchema>;

const STARTING_PRESET: WorldPreset = "low_magic_frontier";
const ROMANCE_STARTING_PRESET: WorldPreset = "starlight_academy";

export const DRAFT_STORAGE_KEYS = {
  classic: "wayfarer.new-world",
  romanceGuided: "wayfarer.new-world.romance-guided",
} as const;

export type DraftStorageKey = (typeof DRAFT_STORAGE_KEYS)[keyof typeof DRAFT_STORAGE_KEYS];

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
    premiseMode: "surprise",
    premise: "",
    premiseHookType: null,
    centralConflict: "",
    premisePreviewSeed: Math.floor(Math.random() * 2 ** 31),
    settings: presetSettings(STARTING_PRESET),
    changedSettings: [],
    inspiredBy: { ...EMPTY_INSPIRED_BY },
    branchWorld: { ...EMPTY_BRANCH_WORLD },
    castScope: { ...EMPTY_CAST_SCOPE },
    sharedCoop: { ...EMPTY_SHARED_COOP },
  };
};

export function romanceGuidedDraftHasProgress(draft: Draft): boolean {
  return (
    draft.name.trim() !== "" ||
    draft.premise.trim() !== "" ||
    draft.traits.length > 0 ||
    draft.preset !== ROMANCE_STARTING_PRESET ||
    draft.changedSettings.length > 0 ||
    draft.premiseMode !== "surprise" ||
    draft.inspiredBy.tropes.length > 0 ||
    draft.inspiredBy.note.trim() !== "" ||
    draft.branchWorld.mode === "fork" ||
    draft.castScope.castSize !== EMPTY_CAST_SCOPE.castSize ||
    draft.castScope.pov !== EMPTY_CAST_SCOPE.pov ||
    draft.castScope.scope !== EMPTY_CAST_SCOPE.scope ||
    draft.castScope.note.trim() !== "" ||
    draft.sharedCoop.mode !== EMPTY_SHARED_COOP.mode ||
    draft.sharedCoop.coPlayerName.trim() !== "" ||
    draft.sharedCoop.coPlayerNote.trim() !== "" ||
    draft.sharedCoop.handoffNote.trim() !== "" ||
    draft.settings.twistRevealMode !== "sealed" ||
    draft.settings.twistRevealEarn !== "discovery_first" ||
    draft.settings.twistRevealNote.trim() !== ""
  );
}

export const newRomanceGuidedDraft = (): Draft => {
  const titleSeed = freshTitleSeed();
  return buildRomanceGuidedDraft(ROMANCE_STARTING_PRESET, titleSeed);
};

function buildRomanceGuidedDraft(preset: WorldPreset, titleSeed: number): Draft {
  return {
    requestId: randomRequestId(),
    preset,
    name: "",
    bio: "",
    goal: "",
    fear: "",
    pronouns: DEFAULT_PRONOUNS,
    traits: [],
    traitSeed: Math.floor(Math.random() * 2 ** 31),
    titleSeed,
    title: titleForDraft(preset, titleSeed),
    premiseMode: "surprise",
    premise: "",
    premiseHookType: null,
    centralConflict: "",
    premisePreviewSeed: Math.floor(Math.random() * 2 ** 31),
    settings: presetSettings(preset),
    changedSettings: [],
    inspiredBy: { ...EMPTY_INSPIRED_BY },
    branchWorld: { ...EMPTY_BRANCH_WORLD },
    castScope: { ...EMPTY_CAST_SCOPE },
    sharedCoop: { ...EMPTY_SHARED_COOP },
  };
}

/** QA genre benchmarks: preset + cast defaults tuned for the scenario. */
export function newRomanceGuidedBenchmarkDraft(preset: WorldPreset): Draft {
  let draft = buildRomanceGuidedDraft(preset, freshTitleSeed());
  if (preset === "qa_anime_courtyard") {
    draft = editDraft(draft, {
      castScope: {
        ...EMPTY_CAST_SCOPE,
        castSize: "wide",
        pov: "ensemble_threads",
        scope: "campus",
      },
    });
  }
  return draft;
}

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

export type Step =
  | "inspired_by"
  | "branch_world"
  | "cast_scope"
  | "shared_coop"
  | "twist_reveal"
  | "world"
  | "story"
  | "character"
  | "rules"
  | "premise";
export type Field =
  | "premise"
  | "centralConflict"
  | "title"
  | "name"
  | "traits"
  | "tone"
  | "pronouns"
  | "goal"
  | "fear"
  | "bio"
  | "inspiredByNote"
  | "branchWorldSource"
  | "branchWorldWhatIf"
  | "branchWorldNote"
  | "castScopeNote"
  | "coPlayerName"
  | "twistRevealNote";
export interface Problem {
  step: Step;
  field: Field;
  message: string;
}

function twistRevealProblems(draft: Draft): Problem[] {
  const problems: Problem[] = [];
  if (draft.settings.twistRevealMode === "shape_hint" && !draft.settings.twistRevealNote.trim()) {
    problems.push({
      step: "twist_reveal",
      field: "twistRevealNote",
      message: "Add a short fiction-only shape hint, or pick Sealed secret.",
    });
  }
  return problems;
}

function sharedCoopProblems(draft: Draft): Problem[] {
  const problems: Problem[] = [];
  if (draft.sharedCoop.mode === "pass_and_play" && !draft.sharedCoop.coPlayerName.trim()) {
    problems.push({
      step: "shared_coop",
      field: "coPlayerName",
      message: "Name the co-player for pass-and-play, or switch to Solo.",
    });
  }
  return problems;
}

function branchWorldProblems(draft: Draft): Problem[] {
  const problems: Problem[] = [];
  if (draft.branchWorld.mode !== "fork") return problems;
  if (!draft.branchWorld.sourceWorldId) {
    problems.push({
      step: "branch_world",
      field: "branchWorldSource",
      message: "Pick an academy world to fork, or start a fresh term.",
    });
  }
  if (draft.branchWorld.sourceWorldId && !draft.branchWorld.whatIf) {
    problems.push({
      step: "branch_world",
      field: "branchWorldWhatIf",
      message: "Choose a what-if lens for this branch.",
    });
  }
  return problems;
}

/** What still needs filling in, in screen order. */
export function findProblems(draft: Draft): Problem[] {
  const problems: Problem[] = [
    ...branchWorldProblems(draft),
    ...sharedCoopProblems(draft),
    ...twistRevealProblems(draft),
  ];
  if (draft.premiseMode === "own" && !draft.premise.trim()) {
    problems.push({
      step: "premise",
      field: "premise",
      message: "Write your premise, or switch to Surprise.",
    });
  }
  if (draft.premiseMode !== "own" && !draft.premise.trim()) {
    problems.push({
      step: "premise",
      field: "premise",
      message: "Generate a premise and pick one to continue.",
    });
  }
  if (draft.premise.trim() && !draft.centralConflict.trim()) {
    problems.push({
      step: "premise",
      field: "centralConflict",
      message: "Name the central conflict this opening should push on.",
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
    openingPremise: draft.premise.trim() || null,
    premiseMode: draft.premiseMode,
    premiseHookType:
      draft.premiseMode === "pick_three" || draft.premiseMode === "roll_for_it"
        ? draft.premiseHookType
        : null,
    centralConflict: draft.centralConflict.trim(),
    settings: draft.settings,
    inspiredBy: draft.inspiredBy,
    branchWorld: draft.branchWorld,
    castScope: draft.castScope,
    sharedCoop: draft.sharedCoop,
  });
}

export function setPremiseMode(draft: Draft, mode: PremiseMode): Draft {
  const cleared =
    mode === draft.premiseMode
      ? draft
      : editDraft(draft, {
          premiseMode: mode,
          premise: "",
          premiseHookType: null,
          centralConflict: "",
        });
  return mode === "own" ? cleared : bumpPremiseSeed(cleared);
}

export function bumpPremiseSeed(draft: Draft): Draft {
  return editDraft(draft, { premisePreviewSeed: (draft.premisePreviewSeed + 1) >>> 0 });
}

export function acceptPremise(
  draft: Draft,
  premise: string,
  hookType: PremiseHookType | null,
  centralConflict?: string,
): Draft {
  return editDraft(draft, {
    premise: premise.trim(),
    premiseHookType: hookType,
    ...(centralConflict !== undefined ? { centralConflict: centralConflict.trim() } : {}),
  });
}

export function premisePreviewRequest(
  draft: Draft,
  variant: GeneratePremisePreviewRequest["variant"],
): GeneratePremisePreviewRequest {
  return {
    preset: draft.preset,
    settings: draft.settings,
    seed: draft.premisePreviewSeed,
    variant,
    character: {
      name: draft.name,
      bio: draft.bio,
      goal: draft.goal,
      fear: draft.fear,
    },
    inspiredBy:
      draft.inspiredBy.tropes.length > 0 || draft.inspiredBy.note.trim()
        ? draft.inspiredBy
        : undefined,
    branchWorld: draft.branchWorld.mode === "fork" ? draft.branchWorld : undefined,
    castScope: draft.castScope,
    sharedCoop:
      draft.sharedCoop.mode !== "solo" || draft.sharedCoop.coPlayerName.trim()
        ? draft.sharedCoop
        : undefined,
  };
}

export function premisePolishRequest(draft: Draft): GeneratePremisePolishRequest | null {
  const draftPremise = draft.premise.trim();
  if (!draftPremise) return null;
  return { ...premisePreviewRequest(draft, "single"), draftPremise };
}

/** The draft survives a reload or the phone closing the app. Storage can be full or blocked. */
const legacyDraftSchema = z
  .object({
    hasOwnPremise: z.boolean().optional(),
  })
  .passthrough();

export function loadDraft(storageKey: DraftStorageKey = DRAFT_STORAGE_KEYS.classic): Draft {
  const fallback =
    storageKey === DRAFT_STORAGE_KEYS.romanceGuided ? newRomanceGuidedDraft : newDraft;
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    const saved = draftSchema.safeParse(raw);
    if (saved.success) {
      return draftSchema.parse({
        ...saved.data,
        inspiredBy: saved.data.inspiredBy ?? { ...EMPTY_INSPIRED_BY },
        branchWorld: saved.data.branchWorld ?? { ...EMPTY_BRANCH_WORLD },
        castScope: saved.data.castScope ?? { ...EMPTY_CAST_SCOPE },
        sharedCoop: saved.data.sharedCoop ?? { ...EMPTY_SHARED_COOP },
      });
    }
    const legacy = legacyDraftSchema.safeParse(raw);
    if (legacy.success && typeof raw === "object" && raw !== null) {
      const { hasOwnPremise, ...rest } = raw as Record<string, unknown>;
      const premiseMode: PremiseMode = hasOwnPremise ? "own" : "surprise";
      const migrated = draftSchema.safeParse({
        ...rest,
        premiseMode,
        premiseHookType: null,
        premisePreviewSeed: Math.floor(Math.random() * 2 ** 31),
        inspiredBy: EMPTY_INSPIRED_BY,
        branchWorld: EMPTY_BRANCH_WORLD,
        castScope: EMPTY_CAST_SCOPE,
        sharedCoop: EMPTY_SHARED_COOP,
      });
      if (migrated.success) return migrated.data;
    }
  } catch {}
  return fallback();
}

export function storeDraft(
  draft: Draft,
  storageKey: DraftStorageKey = DRAFT_STORAGE_KEYS.classic,
): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {}
}

export function clearDraft(storageKey: DraftStorageKey = DRAFT_STORAGE_KEYS.classic): void {
  try {
    localStorage.removeItem(storageKey);
  } catch {}
}
