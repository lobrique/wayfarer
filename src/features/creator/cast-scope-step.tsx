import { editDraft } from "./draft";
import { CHOICE, FieldError, INPUT } from "./fields";
import { CAST_SIZE_OPTIONS, ROMANCE_POV_OPTIONS, STORY_SCOPE_OPTIONS } from "./cast-scope-options";
import { setCastSize, setRomancePov, setStoryScope } from "./cast-scope-draft";
import type { StepProps } from "./creator-wizard";

export function CastScopeStep({ draft, onChange, errors }: StepProps) {
  const { castScope } = draft;

  return (
    <>
      <div>
        <h2 className="font-serif text-xl leading-tight font-semibold">Cast & scope</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Shape how big the ensemble feels, whose feelings sit in the foreground, and how far scenes
          roam. Invented fiction only — no real actors, books, or shows.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-medium">Cast size</legend>
        <div className="flex flex-col gap-2">
          {CAST_SIZE_OPTIONS.map((option) => {
            const selected = castScope.castSize === option.value;
            return (
              <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                <input
                  type="radio"
                  name="castSize"
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(setCastSize(draft, option.value))}
                  className="sr-only"
                />
                <span className="font-medium">{option.label}</span>
                <span className="mt-0.5 text-sm text-muted">{option.description}</span>
                {option.paceNote && (
                  <span className="mt-0.5 text-xs text-muted">{option.paceNote}</span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-medium">POV & focus</legend>
        <div className="flex flex-col gap-2">
          {ROMANCE_POV_OPTIONS.map((option) => {
            const selected = castScope.pov === option.value;
            return (
              <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                <input
                  type="radio"
                  name="romancePov"
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(setRomancePov(draft, option.value))}
                  className="sr-only"
                />
                <span className="font-medium">{option.label}</span>
                <span className="mt-0.5 text-sm text-muted">{option.description}</span>
                {option.paceNote && (
                  <span className="mt-0.5 text-xs text-muted">{option.paceNote}</span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-medium">Story scope</legend>
        <div className="flex flex-col gap-2">
          {STORY_SCOPE_OPTIONS.map((option) => {
            const selected = castScope.scope === option.value;
            return (
              <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                <input
                  type="radio"
                  name="storyScope"
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(setStoryScope(draft, option.value))}
                  className="sr-only"
                />
                <span className="font-medium">{option.label}</span>
                <span className="mt-0.5 text-sm text-muted">{option.description}</span>
                {option.paceNote && (
                  <span className="mt-0.5 text-xs text-muted">{option.paceNote}</span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="field-castScopeNote" className="mb-2 block font-medium">
          Ensemble note <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="field-castScopeNote"
          value={castScope.note}
          onChange={(event) =>
            onChange(editDraft(draft, { castScope: { ...castScope, note: event.target.value } }))
          }
          maxLength={200}
          rows={3}
          placeholder="e.g. a friendly rival in the dorm across the hall…"
          enterKeyHint="next"
          aria-invalid={errors.castScopeNote ? true : undefined}
          aria-describedby={errors.castScopeNote ? "error-castScopeNote" : undefined}
          className={`${INPUT} resize-none`}
        />
        {errors.castScopeNote && (
          <FieldError id="error-castScopeNote">{errors.castScopeNote}</FieldError>
        )}
      </div>
    </>
  );
}
