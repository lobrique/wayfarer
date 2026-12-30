import {
  DEFAULT_PRONOUNS,
  pronounsPresetSchema,
  type GeneratedCustomTrait,
  type TraitType,
} from "@/contracts";
import { Shuffle, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import {
  acceptCustomTrait,
  editDraft,
  MAX_TRAITS,
  poolTraitsInDraft,
  reshuffleTraits,
  replaceCustomTrait,
  toggleTrait,
  type Draft,
  type SelectedTrait,
} from "./draft";
import { FieldError, INPUT, OptionGroup } from "./fields";
import { requestCustomTrait } from "./generate-custom-trait";
import {
  CHARACTER_PLACEHOLDERS,
  OFFER_COUNTS,
  traitsForPreset,
  type PoolTrait,
} from "./trait-pools";
import { shuffleTraitOffer } from "./trait-shuffle";
import { TraitChip, TraitDetail } from "./trait-chip";
import { showTraitDiceUi } from "./trait-dice-ui";
import type { StepProps } from "./creator-wizard";

const PRONOUN_OPTIONS = pronounsPresetSchema.options.map((value) => ({
  value,
  label: value,
}));

export function CharacterStep({ draft, onChange, errors }: StepProps) {
  const placeholders = CHARACTER_PLACEHOLDERS[draft.preset];
  const pool = traitsForPreset(draft.preset);
  const selectedPool = poolTraitsInDraft(draft);
  const offer = useMemo(
    () =>
      shuffleTraitOffer(pool.strengths, pool.flaws, draft.traitSeed, selectedPool, OFFER_COUNTS),
    [draft.traitSeed, selectedPool, pool.flaws, pool.strengths],
  );
  const [detailId, setDetailId] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const isFull = draft.traits.length >= MAX_TRAITS;
  const showDiceModifier = showTraitDiceUi(draft.settings);

  const detailTrait =
    [...offer.strengths, ...offer.flaws].find((trait) => trait.id === detailId) ??
    selectedPool.find((trait) => trait.id === detailId);

  return (
    <>
      <div>
        <label htmlFor="field-name" className="mb-2 block font-medium">
          Name
        </label>
        <input
          id="field-name"
          value={draft.name}
          onChange={(event) => onChange(editDraft(draft, { name: event.target.value }))}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="next"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "error-name" : undefined}
          className={`${INPUT} h-12`}
        />
        {errors.name && <FieldError id="error-name">{errors.name}</FieldError>}
      </div>

      {draft.pronouns.kind === "preset" ? (
        <OptionGroup
          legend="Pronouns"
          name="pronouns"
          layout="row"
          options={PRONOUN_OPTIONS}
          value={draft.pronouns.value}
          onChange={(value) => onChange(editDraft(draft, { pronouns: { kind: "preset", value } }))}
        />
      ) : (
        <p className="font-medium">Pronouns</p>
      )}
      <label className="-mt-4 flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.pronouns.kind === "custom"}
          onChange={(event) =>
            onChange(
              editDraft(draft, {
                pronouns: event.target.checked ? { kind: "custom", value: "" } : DEFAULT_PRONOUNS,
              }),
            )
          }
        />
        Custom pronouns
      </label>
      {draft.pronouns.kind === "custom" && (
        <div>
          <input
            id="field-pronouns"
            aria-label="Custom pronouns"
            value={draft.pronouns.value}
            onChange={(event) =>
              onChange(
                editDraft(draft, { pronouns: { kind: "custom", value: event.target.value } }),
              )
            }
            maxLength={40}
            className={`${INPUT} h-12`}
          />
          {errors.pronouns && <FieldError id="error-pronouns">{errors.pronouns}</FieldError>}
        </div>
      )}

      <div>
        <label htmlFor="field-bio" className="mb-2 block font-medium">
          Background <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="field-bio"
          value={draft.bio}
          onChange={(event) => onChange(editDraft(draft, { bio: event.target.value }))}
          rows={3}
          maxLength={500}
          placeholder={placeholders.bio}
          className={`${INPUT} py-3`}
        />
      </div>

      <div>
        <label htmlFor="field-goal" className="mb-2 block font-medium">
          Goal <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id="field-goal"
          value={draft.goal}
          onChange={(event) => onChange(editDraft(draft, { goal: event.target.value }))}
          maxLength={500}
          placeholder={placeholders.goal}
          className={`${INPUT} h-12`}
        />
      </div>

      <div>
        <label htmlFor="field-fear" className="mb-2 block font-medium">
          Fear <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id="field-fear"
          value={draft.fear}
          onChange={(event) => onChange(editDraft(draft, { fear: event.target.value }))}
          maxLength={500}
          placeholder={placeholders.fear}
          className={`${INPUT} h-12`}
        />
      </div>

      <fieldset aria-describedby={errors.traits ? "error-traits" : undefined}>
        <legend className="mb-2 font-medium">
          Traits{" "}
          <span className="font-normal text-muted">
            ({draft.traits.length} of {MAX_TRAITS}, at least 2)
          </span>
        </legend>
        {draft.traits.length > 0 && (
          <p className="mb-2 text-sm text-muted">
            Selected:{" "}
            {draft.traits
              .map((trait) =>
                showDiceModifier
                  ? `${trait.name} (${trait.modifier > 0 ? "+" : ""}${trait.modifier})`
                  : trait.name,
              )
              .join(", ")}
          </p>
        )}
        {!showDiceModifier && (
          <p className="mb-2 text-sm text-muted">
            Dice are off for this world — traits flavor scenes, not stat modifiers.
          </p>
        )}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(reshuffleTraits(draft))}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium"
          >
            <Shuffle aria-hidden className="size-4" />
            Shuffle offers
          </button>
          <button
            type="button"
            disabled={isFull}
            onClick={() => setCustomOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium disabled:opacity-45"
          >
            <Sparkles aria-hidden className="size-4" />
            Invent a trait
          </button>
        </div>
        <div className="portrait-play:max-h-[min(42dvh,28rem)] portrait-play:overflow-y-auto portrait-play:overscroll-contain portrait-play:pr-0.5">
          <TraitSection
            label="Strengths"
            traits={offer.strengths}
            draft={draft}
            isFull={isFull}
            showDiceModifier={showDiceModifier}
            detailId={detailId}
            onDetail={setDetailId}
            onChange={onChange}
          />
          <TraitSection
            label="Flaws"
            traits={offer.flaws}
            draft={draft}
            isFull={isFull}
            showDiceModifier={showDiceModifier}
            detailId={detailId}
            onDetail={setDetailId}
            onChange={onChange}
          />
        </div>
        {detailTrait && (
          <div className="mt-3">
            <TraitDetail trait={detailTrait} showDiceModifier={showDiceModifier} />
          </div>
        )}
        {errors.traits && <FieldError id="error-traits">{errors.traits}</FieldError>}
      </fieldset>

      {customOpen && (
        <CustomTraitPanel
          draft={draft}
          showDiceModifier={showDiceModifier}
          onClose={() => setCustomOpen(false)}
          onAccept={(trait) => {
            onChange(acceptCustomTrait(draft, trait));
            setCustomOpen(false);
          }}
          onReplace={(previous, trait) => onChange(replaceCustomTrait(draft, previous, trait))}
        />
      )}
    </>
  );
}

function TraitSection({
  label,
  traits,
  draft,
  isFull,
  showDiceModifier,
  detailId,
  onDetail,
  onChange,
}: {
  label: string;
  traits: PoolTrait[];
  draft: Draft;
  isFull: boolean;
  showDiceModifier: boolean;
  detailId: string | null;
  onDetail: (id: string | null) => void;
  onChange: (draft: Draft) => void;
}) {
  return (
    <div className="mt-3">
      <p className="mb-2 text-sm font-medium text-muted">{label}</p>
      <div className="flex flex-wrap gap-2">
        {traits.map((trait) => {
          const isChosen = draft.traits.some((entry) => entry.traitId === trait.id);
          return (
            <TraitChip
              key={trait.id}
              trait={trait}
              isChosen={isChosen}
              disabled={isFull && !isChosen}
              isDetailOpen={detailId === trait.id}
              showDiceModifier={showDiceModifier}
              onToggle={() => onChange(toggleTrait(draft, trait))}
              onShowDetail={() => onDetail(detailId === trait.id ? null : trait.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

function generatedToSelected(type: TraitType, generated: GeneratedCustomTrait): SelectedTrait {
  return {
    traitId: null,
    name: generated.name,
    type,
    rollTags: [...generated.rollTags],
    modifier: type === "strength" ? 2 : -2,
    npcReaction: generated.npcReaction,
    downside: generated.downside,
    isCustom: true,
  };
}

function CustomTraitPanel({
  draft,
  showDiceModifier,
  onClose,
  onAccept,
  onReplace,
}: {
  draft: Draft;
  showDiceModifier: boolean;
  onClose: () => void;
  onAccept: (trait: SelectedTrait) => void;
  onReplace: (previousName: string, trait: SelectedTrait) => void;
}) {
  const [type, setType] = useState<TraitType>("strength");
  const [hint, setHint] = useState("");
  const [preview, setPreview] = useState<SelectedTrait | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);
    setError(null);
    const result = await requestCustomTrait({
      preset: draft.preset,
      type,
      hint: hint || undefined,
    });
    setBusy(false);
    if ("error" in result) {
      setError(result.error.message);
      return;
    }
    const entry = generatedToSelected(type, result.trait);
    setPreview(entry);
    setNameDraft(entry.name);
    setEditingName(false);
  }

  function applyEditedName() {
    if (!preview) return;
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setPreview({ ...preview, name: trimmed.slice(0, 40) });
    setEditingName(false);
  }

  return (
    <div
      role="dialog"
      aria-labelledby="custom-trait-title"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas px-safe pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-4">
        <h2 id="custom-trait-title" className="font-medium">
          Invent a trait
        </h2>
        <p className="text-sm text-muted">Uses a quick free preview. Does not spend model usage.</p>
        <div className="flex gap-2">
          {(["strength", "flaw"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className="min-h-11 flex-1 rounded-lg border border-line bg-surface capitalize aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
            >
              {value}
            </button>
          ))}
        </div>
        <input
          value={hint}
          onChange={(event) => setHint(event.target.value)}
          maxLength={120}
          placeholder="Optional hint (e.g. scared of heights)"
          className={`${INPUT} h-12`}
        />
        {preview && (
          <div className="rounded-lg border border-line bg-surface p-3 text-sm">
            {editingName ? (
              <input
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                maxLength={40}
                className={`${INPUT} h-10`}
              />
            ) : (
              <p className="font-medium">
                {preview.name}
                {showDiceModifier ? ` (${preview.modifier > 0 ? "+" : ""}${preview.modifier})` : ""}
              </p>
            )}
            <p className="mt-1 text-muted">{preview.npcReaction}</p>
            <p className="mt-1 text-muted">{preview.downside}</p>
            {showDiceModifier && (
              <p className="mt-1 text-xs text-muted">Tags: {preview.rollTags.join(", ")}</p>
            )}
          </div>
        )}
        {error && <FieldError id="custom-trait-error">{error}</FieldError>}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void generate()}
            className="btn-primary min-h-11 flex-1"
          >
            {preview ? "Regenerate" : "Preview"}
          </button>
          {preview && (
            <>
              <button
                type="button"
                className="min-h-11 flex-1 rounded-lg border border-line bg-surface"
                onClick={() => (editingName ? applyEditedName() : setEditingName(true))}
              >
                {editingName ? "Save name" : "Edit name"}
              </button>
              <button
                type="button"
                className="min-h-11 flex-1 rounded-lg border border-line bg-surface"
                onClick={() => {
                  const existing = draft.traits.find((trait) => trait.isCustom);
                  if (existing) onReplace(existing.name, preview);
                  else onAccept(preview);
                }}
              >
                Accept
              </button>
            </>
          )}
          <button type="button" onClick={onClose} className="min-h-11 flex-1 text-sm text-muted">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
