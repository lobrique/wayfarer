import { isPresetTone, normalizeToneFields, TONE_PRESETS } from "@/contracts";
import { changeSettings } from "./draft";
import { FieldError, INPUT, OptionGroup } from "./fields";
import {
  CONSEQUENCES,
  DICE,
  HEAT_LEVELS,
  LOVE_INTEREST_MODES,
  MODEL_USAGE,
  MODEL_USAGE_STOPS,
  modelUsageStopFromIndex,
  modelUsageStopIndex,
  TURN_LENGTHS,
  ROMANCE_PACINGS,
  STRUCTURES,
  type Option,
} from "./options";
import type { StepProps } from "./world-creator";

const OWN_TONE = "own";
const TONES: readonly Option<string>[] = [
  ...TONE_PRESETS.map((tone) => ({ value: tone, label: tone })),
  { value: OWN_TONE, label: "My Own" },
];

export function RulesStep({ draft, onChange, errors }: StepProps) {
  const { settings } = draft;
  const isPresetToneSelected = isPresetTone(settings.tone);
  const usage = MODEL_USAGE[settings.modelUsageStop];

  const setTone = (tone: string) => onChange(changeSettings(draft, normalizeToneFields(tone)));

  return (
    <>
      <div>
        <OptionGroup
          legend="Tone"
          name="tone"
          layout="grid"
          options={TONES}
          value={isPresetToneSelected ? settings.tone : OWN_TONE}
          onChange={(tone) => setTone(tone === OWN_TONE ? "" : tone)}
        />
        {!isPresetToneSelected && (
          <>
            <input
              id="field-tone"
              aria-label="Your own tone"
              aria-invalid={errors.tone ? true : undefined}
              aria-describedby={errors.tone ? "error-tone" : undefined}
              value={settings.tone}
              onChange={(event) => setTone(event.target.value)}
              maxLength={200}
              placeholder="Dry, wistful, a little absurd"
              className={`${INPUT} mt-2 h-12`}
            />
            {errors.tone && <FieldError id="error-tone">{errors.tone}</FieldError>}
          </>
        )}
      </div>

      <OptionGroup
        legend="Structure"
        name="structure"
        layout="list"
        options={STRUCTURES}
        value={settings.structure}
        onChange={(structure) => onChange(changeSettings(draft, { structure }))}
      />
      <OptionGroup
        legend="Consequences"
        name="consequences"
        options={CONSEQUENCES}
        value={settings.consequences}
        onChange={(consequences) => onChange(changeSettings(draft, { consequences }))}
      />
      <OptionGroup
        legend="Turn length"
        name="turn-length"
        options={TURN_LENGTHS}
        value={settings.turnLength}
        onChange={(turnLength) => onChange(changeSettings(draft, { turnLength }))}
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={settings.turnLengthAdaptive}
          onChange={(event) =>
            onChange(changeSettings(draft, { turnLengthAdaptive: event.target.checked }))
          }
          className="size-5 accent-accent"
        />
        Adaptive turn length (story can stretch or shorten when the moment needs it)
      </label>
      <OptionGroup
        legend="Dice rolls"
        name="dice"
        options={DICE}
        value={settings.rngFrequency}
        onChange={(rngFrequency) => onChange(changeSettings(draft, { rngFrequency }))}
      />
      {settings.rngFrequency !== "off" && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={settings.tapToRoll}
            onChange={(event) =>
              onChange(changeSettings(draft, { tapToRoll: event.target.checked }))
            }
            className="size-5 accent-accent"
          />
          Tap to roll (reveal the d20 yourself before narration)
        </label>
      )}

      <p className="text-sm text-muted">
        Romance settings apply to adults 18+ only. Heat and intimacy stay within your choices below.
      </p>
      <OptionGroup
        legend="Heat level"
        name="heat"
        options={HEAT_LEVELS}
        value={settings.heatLevel}
        onChange={(heatLevel) => onChange(changeSettings(draft, { heatLevel }))}
      />
      <OptionGroup
        legend="Romance pacing"
        name="romance-pacing"
        options={ROMANCE_PACINGS}
        value={settings.romancePacing}
        onChange={(romancePacing) => onChange(changeSettings(draft, { romancePacing }))}
      />
      <OptionGroup
        legend="Love interests"
        name="love-interests"
        options={LOVE_INTEREST_MODES}
        value={settings.loveInterestMode}
        onChange={(loveInterestMode) => onChange(changeSettings(draft, { loveInterestMode }))}
      />

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="field-usage" className="font-medium">
            Model usage
          </label>
          <span className="text-sm font-medium text-accent">{usage.label}</span>
        </div>
        <input
          id="field-usage"
          type="range"
          min={1}
          max={MODEL_USAGE_STOPS.length}
          step={1}
          value={modelUsageStopIndex(settings.modelUsageStop)}
          aria-valuetext={usage.label}
          onChange={(event) =>
            onChange(
              changeSettings(draft, {
                modelUsageStop: modelUsageStopFromIndex(event.target.valueAsNumber),
              }),
            )
          }
          className="mt-1 h-11 w-full cursor-pointer accent-accent"
        />
        <p className="text-sm text-muted">{usage.description}</p>
      </div>
    </>
  );
}
