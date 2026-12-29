import { useId, useState, type ReactNode } from "react";
import {
  MODEL_USAGE_COST_HINTS,
  TONE_PRESETS,
  typicalTurnBudgetHint,
  type ModelUsageMeter,
  type WorldPreset,
  type WorldSettings,
} from "@/contracts";
import { ChangedMarker } from "@/features/rules/changed-marker";
import { CONSEQUENCE_DETAIL_ROWS } from "@/features/rules/consequence-details";
import {
  hasChangedRules,
  isRuleChangedFromPreset,
  resetRulesPatch,
} from "@/features/rules/preset-diff";
import { TonePreviewField } from "@/features/rules/tone-preview-field";
import { ModelUsageMeter as ModelUsageBudgetMeter } from "../model-usage-meter";
import { ModelUsageSlider } from "../model-usage-slider";
import {
  CONSEQUENCES,
  describeSetting,
  HEAT_LEVEL,
  LOVE_INTEREST_MODE,
  MODEL_USAGE,
  TURN_LENGTH,
  RNG_FREQUENCY,
  ROMANCE_PACING,
  SETTING_NAMES,
  STORY_MODE,
  STRUCTURE,
} from "../setting-options";
import type { SettingName, SettingsEditor } from "../use-world-settings";
import { SectionHeading } from "./section-parts";

const STATUS_TEXT = {
  idle: "Changes save right away and apply from the next turn.",
  saving: "Saving…",
};

export function SettingsSection({
  editor,
  preset,
  modelUsageMeter,
}: {
  editor: SettingsEditor;
  preset: WorldPreset;
  modelUsageMeter: ModelUsageMeter;
}) {
  const { settings, save, savePatch } = editor;

  const failure = (name: SettingName) =>
    editor.failures[name] && (
      <p role="alert" className="mt-1 text-sm text-danger">
        Not saved, so this is still {describeSetting(name, settings)}. {editor.failures[name]}
      </p>
    );

  const changed = (key: SettingName) => isRuleChangedFromPreset(preset, settings, key);
  const canReset = hasChangedRules(preset, settings);

  return (
    <>
      <SectionHeading>World Settings</SectionHeading>
      <p role="status" className="mt-1 text-sm text-muted">
        {STATUS_TEXT[editor.status === "saving" ? "saving" : "idle"]}
      </p>

      {canReset && (
        <button
          type="button"
          onClick={() => savePatch(resetRulesPatch(preset, settings))}
          className="mt-4 min-h-11 w-full rounded-lg border border-line bg-canvas text-sm font-medium"
        >
          Reset all rules to preset defaults
        </button>
      )}

      <div className="mt-5 space-y-7">
        <div className="rounded-lg border border-line bg-canvas p-3">
          <p className="font-medium">{SETTING_NAMES.storyMode}</p>
          <p className="text-sm text-muted">{STORY_MODE[settings.storyMode].description}</p>
          <p className="mt-1 text-sm">{describeSetting("storyMode", settings)}</p>
        </div>
        <div>
          <ModelUsageSlider
            value={settings.modelUsageStop}
            onChange={(stop) => save("modelUsageStop", stop)}
            changed={changed("modelUsageStop")}
          />
          <p className="text-sm text-muted">{MODEL_USAGE[settings.modelUsageStop].description}</p>
          <p className="mt-1 text-sm text-muted">
            {MODEL_USAGE_COST_HINTS[settings.modelUsageStop]}
          </p>
          <p className="text-xs text-muted">{typicalTurnBudgetHint(settings.modelUsageStop)}</p>
          <ModelUsageBudgetMeter meter={modelUsageMeter} />
          {failure("modelUsageStop")}
        </div>
        <OptionGroup
          name="rngFrequency"
          options={RNG_FREQUENCY}
          settings={settings}
          onChange={save}
          failure={failure("rngFrequency")}
          changed={changed("rngFrequency")}
        />
        <ToneField
          preset={preset}
          tone={settings.tone}
          changed={changed("tone")}
          onSave={(tone) => save("tone", tone)}
        >
          {failure("tone")}
        </ToneField>
        <OptionGroup
          name="structure"
          options={STRUCTURE}
          settings={settings}
          onChange={save}
          failure={failure("structure")}
          changed={changed("structure")}
        />
        <div>
          <OptionGroup
            name="consequences"
            options={CONSEQUENCES}
            settings={settings}
            onChange={save}
            failure={failure("consequences")}
            changed={changed("consequences")}
          />
          <dl className="mt-2 space-y-2 rounded-lg border border-line bg-canvas p-3 text-sm">
            {CONSEQUENCE_DETAIL_ROWS[settings.consequences].map(({ label, text }) => (
              <div key={label}>
                <dt className="font-medium">{label}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <OptionGroup
          name="turnLength"
          options={TURN_LENGTH}
          settings={settings}
          onChange={save}
          failure={failure("turnLength")}
          changed={changed("turnLength")}
        />
        <p className="text-sm text-muted">
          Romance is for adults 18+. Intimacy stays within the heat level you pick.
        </p>
        <OptionGroup
          name="heatLevel"
          options={HEAT_LEVEL}
          settings={settings}
          onChange={save}
          failure={failure("heatLevel")}
          changed={changed("heatLevel")}
        />
        <OptionGroup
          name="romancePacing"
          options={ROMANCE_PACING}
          settings={settings}
          onChange={save}
          failure={failure("romancePacing")}
          changed={changed("romancePacing")}
        />
        <OptionGroup
          name="loveInterestMode"
          options={LOVE_INTEREST_MODE}
          settings={settings}
          onChange={save}
          failure={failure("loveInterestMode")}
          changed={changed("loveInterestMode")}
        />
      </div>
    </>
  );
}

function OptionGroup<
  Name extends
    | "rngFrequency"
    | "structure"
    | "consequences"
    | "turnLength"
    | "heatLevel"
    | "romancePacing"
    | "loveInterestMode",
>({
  name,
  options,
  settings,
  onChange,
  failure,
  changed,
}: {
  name: Name;
  options: Record<WorldSettings[Name], { label: string; description: string }>;
  settings: WorldSettings;
  onChange: (name: Name, value: WorldSettings[Name]) => void;
  failure: ReactNode;
  changed: boolean;
}) {
  const id = useId();
  const entries = Object.entries(options) as [
    WorldSettings[Name],
    { label: string; description: string },
  ][];
  return (
    <fieldset>
      <legend className="font-medium">
        {SETTING_NAMES[name]}
        <ChangedMarker changed={changed} />
      </legend>
      {failure}
      <div className="mt-1">
        {entries.map(([value, { label, description }]) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
            <input
              type="radio"
              name={id}
              checked={settings[name] === value}
              onChange={() => onChange(name, value)}
              aria-labelledby={`${id}-${value}`}
              aria-describedby={`${id}-${value}-about`}
              className="mt-0.5 size-5 shrink-0 accent-accent"
            />
            <span>
              <span id={`${id}-${value}`} className="block">
                {label}
              </span>
              <span id={`${id}-${value}-about`} className="block text-sm text-muted">
                {description}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ToneField({
  preset,
  tone,
  changed,
  onSave,
  children,
}: {
  preset: WorldPreset;
  tone: string;
  changed: boolean;
  onSave: (tone: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  // Null shows the saved tone.
  const [typed, setTyped] = useState<string | null>(null);

  const commit = (value: string) => {
    setTyped(null);
    const next = value.trim();
    if (next && next !== tone) onSave(next);
  };

  const previewTone = typed ?? tone;

  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {SETTING_NAMES.tone}
        <ChangedMarker changed={changed} />
      </label>
      <p id={`${id}-about`} className="text-sm text-muted">
        Pick one or write your own.
      </p>
      {children}
      <input
        id={id}
        aria-describedby={`${id}-about`}
        value={previewTone}
        maxLength={200}
        enterKeyHint="done"
        onChange={(event) => setTyped(event.target.value)}
        onBlur={() => typed !== null && commit(typed)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing && typed !== null) {
            commit(typed);
          }
        }}
        className="mt-2 min-h-11 w-full rounded-lg border border-muted bg-canvas px-3 text-base"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {TONE_PRESETS.map((tonePreset) => (
          <button
            key={tonePreset}
            type="button"
            aria-pressed={tone === tonePreset}
            onClick={() => commit(tonePreset)}
            className="min-h-11 rounded-lg border border-line px-3 text-sm aria-pressed:border-accent aria-pressed:font-medium"
          >
            {tonePreset}
          </button>
        ))}
      </div>
      <TonePreviewField preset={preset} tone={previewTone} disabled={!previewTone.trim()} />
    </div>
  );
}
