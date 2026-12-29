import { CHOICE, FieldError, INPUT } from "./fields";
import { TWIST_REVEAL_EARN_OPTIONS, TWIST_REVEAL_MODE_OPTIONS } from "./twist-reveal-options";
import { setTwistRevealEarn, setTwistRevealMode, setTwistRevealNote } from "./twist-reveal-draft";
import type { StepProps } from "./creator-wizard";

export function TwistRevealStep({ draft, onChange, errors }: StepProps) {
  const { settings } = draft;
  const showEarn = settings.twistRevealMode !== "plain_sight";

  return (
    <>
      <div>
        <h2 className="font-serif text-xl leading-tight font-semibold">Twist reveal</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Choose whether a sealed background beat stays hidden from you until the story earns it.
          Invented fiction only — no real people or franchises.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 font-medium">Hidden beat</legend>
        <div className="flex flex-col gap-2">
          {TWIST_REVEAL_MODE_OPTIONS.map((option) => {
            const selected = settings.twistRevealMode === option.value;
            return (
              <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                <input
                  type="radio"
                  name="twistRevealMode"
                  value={option.value}
                  checked={selected}
                  onChange={() => onChange(setTwistRevealMode(draft, option.value))}
                  className="sr-only"
                />
                <span className="font-medium">{option.label}</span>
                <span className="mt-0.5 text-sm text-muted">{option.description}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {showEarn ? (
        <fieldset>
          <legend className="mb-2 font-medium">Earn the reveal</legend>
          <div className="flex flex-col gap-2">
            {TWIST_REVEAL_EARN_OPTIONS.map((option) => {
              const selected = settings.twistRevealEarn === option.value;
              return (
                <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
                  <input
                    type="radio"
                    name="twistRevealEarn"
                    value={option.value}
                    checked={selected}
                    onChange={() => onChange(setTwistRevealEarn(draft, option.value))}
                    className="sr-only"
                  />
                  <span className="font-medium">{option.label}</span>
                  <span className="mt-0.5 text-sm text-muted">{option.description}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {settings.twistRevealMode === "shape_hint" ? (
        <div>
          <label htmlFor="field-twistRevealNote" className="mb-2 block font-medium">
            Shape hint
          </label>
          <textarea
            id="field-twistRevealNote"
            value={settings.twistRevealNote}
            onChange={(event) => onChange(setTwistRevealNote(draft, event.target.value))}
            maxLength={200}
            rows={3}
            placeholder="e.g. someone is not who their badge says at the winter formal…"
            enterKeyHint="next"
            aria-invalid={errors.twistRevealNote ? true : undefined}
            aria-describedby={errors.twistRevealNote ? "error-twistRevealNote" : undefined}
            className={`${INPUT} resize-none`}
          />
          {errors.twistRevealNote ? (
            <FieldError id="error-twistRevealNote">{errors.twistRevealNote}</FieldError>
          ) : (
            <p className="mt-2 text-sm text-muted">
              Wayfarer invents the details. You will not see the secret until play earns it.
            </p>
          )}
        </div>
      ) : null}
    </>
  );
}
