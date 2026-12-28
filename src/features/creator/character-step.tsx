import { Plus } from "lucide-react";
import { useState } from "react";
import { editDraft, MAX_TRAIT_LENGTH, MAX_TRAITS, toggleTrait } from "./draft";
import { FieldError, INPUT } from "./fields";
import { suggestedTraits } from "./options";
import type { StepProps } from "./world-creator";

export function CharacterStep({ draft, onChange, errors }: StepProps) {
  const [customTrait, setCustomTrait] = useState("");
  const suggestions = suggestedTraits(draft.preset);
  const ownTraits = draft.traits.filter((trait) => !suggestions.includes(trait));
  const isFull = draft.traits.length >= MAX_TRAITS;

  function addCustomTrait() {
    const isRepeat = draft.traits.some(
      (trait) => trait.toLowerCase() === customTrait.trim().toLowerCase(),
    );
    if (!isRepeat) onChange(toggleTrait(draft, customTrait));
    setCustomTrait("");
  }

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
          maxLength={80}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="next"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "error-name" : undefined}
          className={`${INPUT} h-12`}
        />
        {errors.name && <FieldError id="error-name">{errors.name}</FieldError>}
      </div>

      <div>
        <label htmlFor="field-bio" className="mb-2 block font-medium">
          Background <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="field-bio"
          value={draft.bio}
          onChange={(event) => onChange(editDraft(draft, { bio: event.target.value }))}
          rows={3}
          maxLength={1000}
          placeholder="A retired bell-founder with one job left to finish."
          className={`${INPUT} py-3`}
        />
      </div>

      <fieldset aria-describedby={errors.traits ? "error-traits" : undefined}>
        <legend className="mb-2 font-medium">
          Traits{" "}
          <span className="font-normal text-muted">
            ({draft.traits.length} of {MAX_TRAITS}, at least 2)
          </span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {[...ownTraits, ...suggestions].map((trait) => {
            const isChosen = draft.traits.includes(trait);
            return (
              <button
                key={trait}
                type="button"
                aria-pressed={isChosen}
                disabled={isFull && !isChosen}
                onClick={() => onChange(toggleTrait(draft, trait))}
                className="min-h-11 rounded-full border border-line bg-surface px-4 text-sm font-medium wrap-anywhere disabled:opacity-45 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
              >
                {trait}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            id="field-traits"
            aria-label="Add your own trait"
            value={customTrait}
            onChange={(event) => setCustomTrait(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              addCustomTrait();
            }}
            maxLength={MAX_TRAIT_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            disabled={isFull}
            placeholder={isFull ? "Tap a trait to swap it out" : "Add your own"}
            className={`${INPUT} h-12 min-w-0 flex-1`}
          />
          <button
            type="button"
            aria-label="Add trait"
            disabled={isFull || !customTrait.trim()}
            onClick={addCustomTrait}
            className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface disabled:opacity-45"
          >
            <Plus aria-hidden className="size-5" />
          </button>
        </div>
        {errors.traits && <FieldError id="error-traits">{errors.traits}</FieldError>}
      </fieldset>
    </>
  );
}
