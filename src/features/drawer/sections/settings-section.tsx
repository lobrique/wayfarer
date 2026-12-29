import { useId, useState, type ReactNode } from "react";
import { TONE_PRESETS, type WorldSettings } from "@/contracts";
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
  STRUCTURE,
} from "../setting-options";
import type { SettingName, SettingsEditor } from "../use-world-settings";
import { SectionHeading } from "./section-parts";

const STATUS_TEXT = {
  idle: "Changes save right away and apply from the next turn.",
  saving: "Saving…",
  saved: "Saved. Applies from the next turn.",
};

export function SettingsSection({ editor }: { editor: SettingsEditor }) {
  const { settings, save } = editor;

  const failure = (name: SettingName) =>
    editor.failures[name] && (
      <p role="alert" className="mt-1 text-sm text-danger">
        Not saved, so this is still {describeSetting(name, settings)}. {editor.failures[name]}
      </p>
    );

  return (
    <>
      <SectionHeading>World Settings</SectionHeading>
      <p role="status" className="mt-1 text-sm text-muted">
        {STATUS_TEXT[editor.status]}
      </p>

      <div className="mt-5 space-y-7">
        <div>
          <ModelUsageSlider
            value={settings.modelUsageStop}
            onChange={(stop) => save("modelUsageStop", stop)}
          />
          <p className="text-sm text-muted">{MODEL_USAGE[settings.modelUsageStop].description}</p>
          {failure("modelUsageStop")}
        </div>
        <OptionGroup
          name="rngFrequency"
          options={RNG_FREQUENCY}
          settings={settings}
          onChange={save}
          failure={failure("rngFrequency")}
        />
        <ToneField tone={settings.tone} onSave={(tone) => save("tone", tone)}>
          {failure("tone")}
        </ToneField>
        <OptionGroup
          name="structure"
          options={STRUCTURE}
          settings={settings}
          onChange={save}
          failure={failure("structure")}
        />
        <OptionGroup
          name="consequences"
          options={CONSEQUENCES}
          settings={settings}
          onChange={save}
          failure={failure("consequences")}
        />
        <OptionGroup
          name="turnLength"
          options={TURN_LENGTH}
          settings={settings}
          onChange={save}
          failure={failure("turnLength")}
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
        />
        <OptionGroup
          name="romancePacing"
          options={ROMANCE_PACING}
          settings={settings}
          onChange={save}
          failure={failure("romancePacing")}
        />
        <OptionGroup
          name="loveInterestMode"
          options={LOVE_INTEREST_MODE}
          settings={settings}
          onChange={save}
          failure={failure("loveInterestMode")}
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
}: {
  name: Name;
  options: Record<WorldSettings[Name], { label: string; description: string }>;
  settings: WorldSettings;
  onChange: (name: Name, value: WorldSettings[Name]) => void;
  failure: ReactNode;
}) {
  const id = useId();
  const entries = Object.entries(options) as [
    WorldSettings[Name],
    { label: string; description: string },
  ][];
  return (
    <fieldset>
      <legend className="font-medium">{SETTING_NAMES[name]}</legend>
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
  tone,
  onSave,
  children,
}: {
  tone: string;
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

  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {SETTING_NAMES.tone}
      </label>
      <p id={`${id}-about`} className="text-sm text-muted">
        Pick one or write your own.
      </p>
      {children}
      <input
        id={id}
        aria-describedby={`${id}-about`}
        value={typed ?? tone}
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
        {TONE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            aria-pressed={tone === preset}
            onClick={() => commit(preset)}
            className="min-h-11 rounded-lg border border-line px-3 text-sm aria-pressed:border-accent aria-pressed:font-medium"
          >
            {preset}
          </button>
        ))}
      </div>
    </div>
  );
}
