import {
  isPresetTone,
  MODEL_USAGE_COST_HINTS,
  normalizeToneFields,
  TONE_PRESET_DESCRIPTIONS,
  TONE_PRESETS,
  typicalTurnBudgetHint,
} from "@/contracts";
import { ChangedMarker } from "@/features/rules/changed-marker";
import { CONSEQUENCE_DETAIL_ROWS } from "@/features/rules/consequence-details";
import { hasChangedRules, isRuleChangedFromPreset } from "@/features/rules/preset-diff";
import { MagicTechSlider } from "@/features/rules/magic-tech-slider";
import { RomancePairingPolicyHint } from "@/features/rules/romance-pairing-policy-hint";
import { TonePreviewField } from "@/features/rules/tone-preview-field";
import { changeSettings, resetRulesToPreset } from "./draft";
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
  READING_LEVELS,
  ROMANCE_PACINGS,
  STRUCTURES,
  type Option,
} from "./options";
import type { StepProps } from "./creator-wizard";

const OWN_TONE = "own";
const TONES: readonly Option<string>[] = [
  ...TONE_PRESETS.map((tone) => ({
    value: tone,
    label: tone,
    description: TONE_PRESET_DESCRIPTIONS[tone],
  })),
  {
    value: OWN_TONE,
    label: "My Own",
    description: "Write a short phrase that names the voice you want.",
  },
];

export function RulesStep({ draft, onChange, errors }: StepProps) {
  const { settings, preset } = draft;
  const isPresetToneSelected = isPresetTone(settings.tone);
  const usage = MODEL_USAGE[settings.modelUsageStop];
  const changed = (key: Parameters<typeof isRuleChangedFromPreset>[2]) =>
    isRuleChangedFromPreset(preset, settings, key);
  const canReset = hasChangedRules(preset, settings);

  const setTone = (tone: string) => onChange(changeSettings(draft, normalizeToneFields(tone)));

  return (
    <>
      {canReset && (
        <button
          type="button"
          onClick={() => onChange(resetRulesToPreset(draft))}
          className="min-h-11 w-full rounded-lg border border-line bg-surface text-sm font-medium"
        >
          Reset all rules to preset defaults
        </button>
      )}

      <div>
        <p className="font-medium">
          Tone
          <ChangedMarker changed={changed("tone")} />
        </p>
        <OptionGroup
          name="tone"
          layout="list"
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
        <TonePreviewField preset={preset} tone={settings.tone} disabled={!settings.tone.trim()} />
      </div>

      <OptionGroup
        legend="Reading level"
        name="reading-level"
        options={READING_LEVELS}
        value={settings.readingLevel}
        onChange={(readingLevel) => onChange(changeSettings(draft, { readingLevel }))}
        changed={changed("readingLevel")}
      />

      <MagicTechSlider
        id="field-magic-tech"
        value={settings.magicTechLevel}
        changed={changed("magicTechLevel")}
        onChange={(magicTechLevel) => onChange(changeSettings(draft, { magicTechLevel }))}
      />

      <OptionGroup
        legend="Structure"
        name="structure"
        layout="list"
        options={STRUCTURES}
        value={settings.structure}
        onChange={(structure) => onChange(changeSettings(draft, { structure }))}
        changed={changed("structure")}
      />
      <div>
        <OptionGroup
          legend="Consequences"
          name="consequences"
          options={CONSEQUENCES}
          value={settings.consequences}
          onChange={(consequences) => onChange(changeSettings(draft, { consequences }))}
          changed={changed("consequences")}
        />
        <dl className="mt-2 space-y-2 rounded-lg border border-line bg-surface p-3 text-sm">
          {CONSEQUENCE_DETAIL_ROWS[settings.consequences].map(({ label, text }) => (
            <div key={label}>
              <dt className="font-medium">{label}</dt>
              <dd className="text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
      <OptionGroup
        legend="Turn length"
        name="turn-length"
        options={TURN_LENGTHS}
        value={settings.turnLength}
        onChange={(turnLength) => onChange(changeSettings(draft, { turnLength }))}
        changed={changed("turnLength")}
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
        <span>
          Adaptive turn length (story can stretch or shorten when the moment needs it)
          <ChangedMarker changed={changed("turnLengthAdaptive")} />
        </span>
      </label>
      <OptionGroup
        legend="Dice rolls"
        name="dice"
        options={DICE}
        value={settings.rngFrequency}
        onChange={(rngFrequency) => onChange(changeSettings(draft, { rngFrequency }))}
        changed={changed("rngFrequency")}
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
          <span>
            Tap to roll (reveal the d20 yourself before narration)
            <ChangedMarker changed={changed("tapToRoll")} />
          </span>
        </label>
      )}

      <p className="text-sm text-muted">
        Romance settings apply to adults 18+ only. Heat and intimacy stay within your choices below.
      </p>
      <RomancePairingPolicyHint settings={settings} />
      <OptionGroup
        legend="Heat level"
        name="heat"
        options={HEAT_LEVELS}
        value={settings.heatLevel}
        onChange={(heatLevel) => onChange(changeSettings(draft, { heatLevel }))}
        changed={changed("heatLevel")}
      />
      <OptionGroup
        legend="Romance pacing"
        name="romance-pacing"
        options={ROMANCE_PACINGS}
        value={settings.romancePacing}
        onChange={(romancePacing) => onChange(changeSettings(draft, { romancePacing }))}
        changed={changed("romancePacing")}
      />
      <OptionGroup
        legend="Love interests"
        name="love-interests"
        options={LOVE_INTEREST_MODES}
        value={settings.loveInterestMode}
        onChange={(loveInterestMode) => onChange(changeSettings(draft, { loveInterestMode }))}
        changed={changed("loveInterestMode")}
      />

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="field-usage" className="font-medium">
            Model usage
            <ChangedMarker changed={changed("modelUsageStop")} />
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
        <p className="text-xs text-muted">{usage.paceNote}</p>
        <p className="mt-1 text-sm text-muted">{MODEL_USAGE_COST_HINTS[settings.modelUsageStop]}</p>
        <p className="text-xs text-muted">{typicalTurnBudgetHint(settings.modelUsageStop)}</p>
      </div>
    </>
  );
}
