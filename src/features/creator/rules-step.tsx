import { modelUsageTierSchema, TONE_PRESETS } from "@/contracts";
import { changeSettings } from "./draft";
import { FieldError, INPUT, OptionGroup } from "./fields";
import {
  CONSEQUENCES,
  DICE,
  HEAT_LEVELS,
  LOVE_INTEREST_MODES,
  MODEL_USAGE,
  PACINGS,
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
  const isPresetTone = TONE_PRESETS.some((tone) => tone === settings.tone);
  const usage = MODEL_USAGE[settings.modelUsageTier];

  return (
    <>
      <div>
        <OptionGroup
          legend="Tone"
          name="tone"
          layout="grid"
          options={TONES}
          value={isPresetTone ? settings.tone : OWN_TONE}
          onChange={(tone) =>
            onChange(changeSettings(draft, { tone: tone === OWN_TONE ? "" : tone }))
          }
        />
        {!isPresetTone && (
          <>
            <input
              id="field-tone"
              aria-label="Your own tone"
              aria-invalid={errors.tone ? true : undefined}
              aria-describedby={errors.tone ? "error-tone" : undefined}
              value={settings.tone}
              onChange={(event) => onChange(changeSettings(draft, { tone: event.target.value }))}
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
        name="pacing"
        options={PACINGS}
        value={settings.pacing}
        onChange={(pacing) => onChange(changeSettings(draft, { pacing }))}
      />
      <OptionGroup
        legend="Dice rolls"
        name="dice"
        options={DICE}
        value={settings.rngFrequency}
        onChange={(rngFrequency) => onChange(changeSettings(draft, { rngFrequency }))}
      />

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
          max={3}
          step={1}
          value={settings.modelUsageTier}
          aria-valuetext={usage.label}
          onChange={(event) =>
            onChange(
              changeSettings(draft, {
                modelUsageTier: modelUsageTierSchema.parse(event.target.valueAsNumber),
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
