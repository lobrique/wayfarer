import type { LibraryWorldSummary } from "@/contracts";
import { editDraft } from "./draft";
import { CHOICE, FieldError, INPUT } from "./fields";
import { BRANCH_WHAT_IF_OPTIONS } from "./branch-world-options";
import {
  clearBranchSource,
  selectBranchSource,
  setBranchWhatIf,
  setBranchWorldMode,
} from "./branch-world-draft";
import type { StepProps } from "./creator-wizard";

type BranchStepProps = StepProps & {
  branchSources?: readonly LibraryWorldSummary[];
};

export function BranchWorldStep({ draft, onChange, errors, branchSources = [] }: BranchStepProps) {
  const { branchWorld } = draft;
  const forking = branchWorld.mode === "fork";
  const sources = branchSources;

  return (
    <>
      <div>
        <h2 className="font-serif text-xl leading-tight font-semibold">Branch world</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Start a brand-new term, or fork one of your saved academy worlds into a what-if timeline.
          Borrow campus mood, not the same plot — fiction only.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-medium">Starting point</legend>
        <div className="flex flex-col gap-2">
          {(
            [
              ["fresh", "Fresh term", "Build a new academy from the presets ahead."],
              ["fork", "Branch from library", "Pick a saved academy and bend one detail."],
            ] as const
          ).map(([value, label, description]) => {
            const selected = branchWorld.mode === value;
            return (
              <label key={value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                <input
                  type="radio"
                  name="branchWorldMode"
                  value={value}
                  checked={selected}
                  onChange={() => onChange(setBranchWorldMode(draft, value))}
                  className="sr-only"
                />
                <span className="font-medium">{label}</span>
                <span className="mt-0.5 text-sm text-muted">{description}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {forking && (
        <>
          <fieldset>
            <legend className="mb-2 font-medium">Academy to fork</legend>
            {sources.length === 0 ? (
              <p className="text-sm leading-relaxed text-muted">
                No saved academy worlds yet — finish a guided romance first, or switch to a fresh
                term.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {sources.map((world) => {
                  const selected = branchWorld.sourceWorldId === world.id;
                  return (
                    <label
                      key={world.id}
                      className={`${CHOICE} flex flex-col px-4 py-3 ${selected ? "" : ""}`}
                    >
                      <input
                        type="radio"
                        name="branchSourceWorld"
                        value={world.id}
                        checked={selected}
                        onChange={() => onChange(selectBranchSource(draft, world))}
                        className="sr-only"
                      />
                      <span className="font-medium">{world.title}</span>
                      <span className="mt-0.5 text-sm text-muted">
                        {world.lastTeaser || world.centralConflict}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {errors.branchWorldSource && (
              <FieldError id="error-branchWorldSource">{errors.branchWorldSource}</FieldError>
            )}
            {branchWorld.sourceWorldId && (
              <button
                type="button"
                className="mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink"
                onClick={() => onChange(clearBranchSource(draft))}
              >
                Clear selection
              </button>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-medium">What-if lens</legend>
            <div className="flex flex-col gap-2">
              {BRANCH_WHAT_IF_OPTIONS.map((option) => {
                const selected = branchWorld.whatIf === option.value;
                const disabled = !branchWorld.sourceWorldId;
                return (
                  <label
                    key={option.value}
                    className={`${CHOICE} flex flex-col px-4 py-3 ${disabled ? "opacity-50" : ""}`}
                  >
                    <input
                      type="radio"
                      name="branchWhatIf"
                      value={option.value}
                      checked={selected}
                      disabled={disabled}
                      onChange={() => onChange(setBranchWhatIf(draft, option.value))}
                      className="sr-only"
                    />
                    <span className="font-medium">{option.label}</span>
                    <span className="mt-0.5 text-sm text-muted">{option.description}</span>
                  </label>
                );
              })}
            </div>
            {errors.branchWorldWhatIf && (
              <FieldError id="error-branchWorldWhatIf">{errors.branchWorldWhatIf}</FieldError>
            )}
          </fieldset>

          <div>
            <label htmlFor="field-branchWorldNote" className="mb-2 block font-medium">
              Divergence note <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="field-branchWorldNote"
              value={branchWorld.note}
              onChange={(event) =>
                onChange(
                  editDraft(draft, {
                    branchWorld: { ...branchWorld, note: event.target.value },
                  }),
                )
              }
              maxLength={200}
              rows={3}
              placeholder="e.g. the winter gala happens before midterms instead of after…"
              enterKeyHint="next"
              aria-invalid={errors.branchWorldNote ? true : undefined}
              aria-describedby={errors.branchWorldNote ? "error-branchWorldNote" : undefined}
              className={`${INPUT} resize-none`}
              disabled={!branchWorld.sourceWorldId}
            />
            {errors.branchWorldNote && (
              <FieldError id="error-branchWorldNote">{errors.branchWorldNote}</FieldError>
            )}
          </div>
        </>
      )}
    </>
  );
}
