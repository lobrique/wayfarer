import { editDraft } from "./draft";
import { CHOICE, FieldError, INPUT } from "./fields";
import { SHARED_COOP_OPTIONS } from "./shared-coop-options";
import { setSharedCoopMode } from "./shared-coop-draft";
import type { StepProps } from "./creator-wizard";

export function SharedCoopStep({
  draft,
  onChange,
  errors,
  partnerLibraryAvailable = false,
}: StepProps) {
  const { sharedCoop } = draft;

  const visibleOptions = SHARED_COOP_OPTIONS.filter(
    (option) => option.value !== "partner_libraries" || partnerLibraryAvailable,
  );

  return (
    <>
      <div>
        <h2 className="font-serif text-xl leading-tight font-semibold">Shared co-op</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Play alone, pass one phone between two people, or seed the same opening in both Primary
          and Partner passcode libraries. Invented fiction only — no real names.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-medium">How you will play</legend>
        <div className="flex flex-col gap-2">
          {visibleOptions.map((option) => {
            const selected = sharedCoop.mode === option.value;
            return (
              <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                <input
                  type="radio"
                  name="sharedCoopMode"
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(setSharedCoopMode(draft, option.value))}
                  className="sr-only"
                />
                <span className="font-medium">{option.label}</span>
                <span className="mt-0.5 text-sm text-muted">{option.description}</span>
              </label>
            );
          })}
        </div>
        {!partnerLibraryAvailable ? (
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Partner library copies appear when this deployment sets a separate{" "}
            <span className="font-mono text-xs">WAYFARER_PARTNER_PASSCODE</span>.
          </p>
        ) : null}
      </fieldset>

      {sharedCoop.mode === "pass_and_play" ? (
        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="field-coPlayerName" className="mb-2 block font-medium">
              Co-player name
            </label>
            <input
              id="field-coPlayerName"
              type="text"
              value={sharedCoop.coPlayerName}
              onChange={(event) =>
                onChange(
                  editDraft(draft, {
                    sharedCoop: { ...sharedCoop, coPlayerName: event.target.value },
                  }),
                )
              }
              maxLength={60}
              placeholder="e.g. Mira Vale"
              enterKeyHint="next"
              aria-invalid={errors.coPlayerName ? true : undefined}
              aria-describedby={errors.coPlayerName ? "error-coPlayerName" : undefined}
              className={INPUT}
            />
            {errors.coPlayerName ? (
              <FieldError id="error-coPlayerName">{errors.coPlayerName}</FieldError>
            ) : null}
          </div>

          <div>
            <label htmlFor="field-coPlayerNote" className="mb-2 block font-medium">
              Co-player note <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="field-coPlayerNote"
              value={sharedCoop.coPlayerNote}
              onChange={(event) =>
                onChange(
                  editDraft(draft, {
                    sharedCoop: { ...sharedCoop, coPlayerNote: event.target.value },
                  }),
                )
              }
              maxLength={200}
              rows={2}
              placeholder="e.g. the scholarship rival who always borrows your notes…"
              enterKeyHint="next"
              className={`${INPUT} resize-none`}
            />
          </div>

          <div>
            <label htmlFor="field-handoffNote" className="mb-2 block font-medium">
              Handoff cue <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="field-handoffNote"
              value={sharedCoop.handoffNote}
              onChange={(event) =>
                onChange(
                  editDraft(draft, {
                    sharedCoop: { ...sharedCoop, handoffNote: event.target.value },
                  }),
                )
              }
              maxLength={200}
              rows={2}
              placeholder="e.g. pass the phone after choices appear…"
              enterKeyHint="next"
              className={`${INPUT} resize-none`}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
