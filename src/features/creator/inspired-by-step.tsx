import { editDraft } from "./draft";
import { CHOICE, FieldError, INPUT } from "./fields";
import { INSPIRED_BY_TROPES, MAX_INSPIRED_BY_TROPES } from "./inspired-by-options";
import { toggleInspiredByTrope } from "./inspired-by-draft";
import type { StepProps } from "./creator-wizard";

export function InspiredByStep({ draft, onChange, errors }: StepProps) {
  const { inspiredBy } = draft;
  const atMax = inspiredBy.tropes.length >= MAX_INSPIRED_BY_TROPES;

  return (
    <>
      <div>
        <h2 className="font-serif text-xl leading-tight font-semibold">Inspired by</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Pick up to three fiction tropes to steer tone. Borrow mood, not plots — do not name real
          books, shows, or people.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-medium">Trope shapes</legend>
        <div className="flex flex-col gap-2">
          {INSPIRED_BY_TROPES.map((option) => {
            const selected = inspiredBy.tropes.includes(option.value);
            const disabled = !selected && atMax;
            return (
              <label
                key={option.value}
                className={`${CHOICE} flex flex-col px-4 py-3 ${disabled ? "opacity-50" : ""}`}
              >
                <input
                  type="checkbox"
                  name="inspiredByTrope"
                  value={option.value}
                  checked={selected}
                  disabled={disabled}
                  onChange={() => onChange(toggleInspiredByTrope(draft, option.value))}
                  className="sr-only"
                />
                <span className="font-medium">{option.label}</span>
                <span className="mt-0.5 text-sm text-muted">{option.description}</span>
              </label>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-muted">
          {inspiredBy.tropes.length} of {MAX_INSPIRED_BY_TROPES} selected. You can skip this and
          continue anytime.
        </p>
      </fieldset>

      <div>
        <label htmlFor="field-inspiredByNote" className="mb-2 block font-medium">
          Vibe note <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="field-inspiredByNote"
          value={inspiredBy.note}
          onChange={(event) =>
            onChange(editDraft(draft, { inspiredBy: { ...inspiredBy, note: event.target.value } }))
          }
          maxLength={200}
          rows={3}
          placeholder="e.g. rain on stone walkways, polite cruelty in the dining hall…"
          enterKeyHint="next"
          aria-invalid={errors.inspiredByNote ? true : undefined}
          aria-describedby={errors.inspiredByNote ? "error-inspiredByNote" : undefined}
          className={`${INPUT} resize-none`}
        />
        {errors.inspiredByNote && (
          <FieldError id="error-inspiredByNote">{errors.inspiredByNote}</FieldError>
        )}
      </div>
    </>
  );
}
