import { useId, useState, type ReactNode } from "react";
import {
  MODEL_USAGE_COST_HINTS,
  TONE_PRESET_DESCRIPTIONS,
  TONE_PRESETS,
  typicalTurnBudgetHint,
  type ModelUsageMeter,
  type WorldPreset,
  type WorldSettings,
} from "@/contracts";
import { ChangedMarker } from "@/features/rules/changed-marker";
import { CONSEQUENCE_DETAIL_ROWS } from "@/features/rules/consequence-details";
import {
  changedRuleKeys,
  isRuleChangedFromPreset,
  resetRulesPatch,
} from "@/features/rules/preset-diff";
import { MagicTechSlider } from "@/features/rules/magic-tech-slider";
import { RomancePairingPolicyHint } from "@/features/rules/romance-pairing-policy-hint";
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
  READING_LEVEL,
  ROMANCE_PACING,
  SETTING_NAMES,
  STORY_MODE,
  STRUCTURE,
  TWIST_REVEAL_EARN,
  TWIST_REVEAL_MODE,
} from "../setting-options";
import { adventureSystemsEnabled } from "../story-mode-ui";
import { PortraitCollapsible } from "../portrait-collapsible";
import type { SettingName, SettingsEditor } from "../use-world-settings";
import { SectionHeading } from "./section-parts";

/** Locked after world creation; shown in the drawer but not sent on reset. */
const READ_ONLY_SETTINGS = new Set<SettingName>([
  "storyMode",
  "heatLevel",
  "twistRevealMode",
  "twistRevealEarn",
  "twistRevealNote",
]);

const STATUS_TEXT: Record<SettingsEditor["status"], string> = {
  idle: "Changes save right away and apply from the next turn.",
  saving: "Saving…",
  saved: "Saved. Applies from the next turn.",
};

export function SettingsSection({
  editor,
  preset,
  centralConflict,
  modelUsageMeter,
}: {
  editor: SettingsEditor;
  preset: WorldPreset;
  centralConflict: string;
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
  const editableChanged = changedRuleKeys(preset, settings).some(
    (key) => !READ_ONLY_SETTINGS.has(key),
  );
  const showAdventureRules = adventureSystemsEnabled(settings.storyMode);

  const resetToPreset = () => {
    const patch = resetRulesPatch(preset, settings);
    for (const key of READ_ONLY_SETTINGS) delete patch[key];
    if (Object.keys(patch).length > 0) savePatch(patch);
  };

  return (
    <>
      <SectionHeading>World Settings</SectionHeading>
      <p role="status" className="mt-1 text-sm text-muted">
        {STATUS_TEXT[editor.status]}
      </p>

      {editableChanged && (
        <button
          type="button"
          onClick={resetToPreset}
          className="mt-4 min-h-11 w-full rounded-lg border border-line bg-canvas text-sm font-medium"
        >
          Reset all rules to preset defaults
        </button>
      )}

      <div className="mt-5 space-y-5 portrait-play:space-y-3">
        <PortraitCollapsible title="Locked at creation" defaultOpen={false}>
          <div className="space-y-4">
            {centralConflict.trim() && (
              <ReadOnlySettingCard
                title="Central conflict"
                description="The tension you set when this world began."
                value={centralConflict.trim()}
              />
            )}
            <ReadOnlyHeatLevel settings={settings} />
            <ReadOnlyStoryMode settings={settings} />
            <ReadOnlyTwistReveal settings={settings} />
          </div>
        </PortraitCollapsible>

        <PortraitCollapsible title="Model & language">
          <div className="space-y-7 portrait-play:space-y-5">
            <MagicTechSlider
              id="drawer-magic-tech"
              value={settings.magicTechLevel}
              changed={changed("magicTechLevel")}
              onChange={(level) => save("magicTechLevel", level)}
            />
            {failure("magicTechLevel")}
            <div>
              <ModelUsageSlider
                value={settings.modelUsageStop}
                onChange={(stop) => save("modelUsageStop", stop)}
                changed={changed("modelUsageStop")}
              />
              <p className="text-sm text-muted">
                {MODEL_USAGE[settings.modelUsageStop].description}
              </p>
              <p className="mt-1 text-sm text-muted">
                {MODEL_USAGE_COST_HINTS[settings.modelUsageStop]}
              </p>
              <p className="text-xs text-muted">{typicalTurnBudgetHint(settings.modelUsageStop)}</p>
              <ModelUsageBudgetMeter meter={modelUsageMeter} />
              {failure("modelUsageStop")}
            </div>
            <OptionGroup
              name="readingLevel"
              options={READING_LEVEL}
              settings={settings}
              onChange={save}
              failure={failure("readingLevel")}
              changed={changed("readingLevel")}
              sortLabels
            />
            <ToneField
              preset={preset}
              tone={settings.tone}
              changed={changed("tone")}
              onSave={(tone) => save("tone", tone)}
            >
              {failure("tone")}
            </ToneField>
          </div>
        </PortraitCollapsible>

        <PortraitCollapsible title="Play rules">
          <div className="space-y-7 portrait-play:space-y-5">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={settings.turnLengthAdaptive}
                onChange={(event) => save("turnLengthAdaptive", event.target.checked)}
                className="size-5 accent-accent"
              />
              <span>
                Adaptive turn length (story can stretch or shorten when the moment needs it)
                <ChangedMarker changed={changed("turnLengthAdaptive")} />
              </span>
            </label>
            {failure("turnLengthAdaptive")}
            <div>
              <OptionGroup
                name="consequences"
                options={CONSEQUENCES}
                settings={settings}
                onChange={save}
                failure={failure("consequences")}
                changed={changed("consequences")}
                sortLabels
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
            {showAdventureRules && (
              <>
                <OptionGroup
                  name="rngFrequency"
                  options={RNG_FREQUENCY}
                  settings={settings}
                  onChange={save}
                  failure={failure("rngFrequency")}
                  changed={changed("rngFrequency")}
                  sortLabels
                />
                {settings.rngFrequency !== "off" && (
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={settings.tapToRoll}
                      onChange={(event) => save("tapToRoll", event.target.checked)}
                      className="size-5 accent-accent"
                    />
                    <span>
                      Tap to roll (reveal the d20 yourself before narration)
                      <ChangedMarker changed={changed("tapToRoll")} />
                    </span>
                  </label>
                )}
                {failure("tapToRoll")}
              </>
            )}
            <OptionGroup
              name="structure"
              options={STRUCTURE}
              settings={settings}
              onChange={save}
              failure={failure("structure")}
              changed={changed("structure")}
              sortLabels
            />
            <OptionGroup
              name="turnLength"
              options={TURN_LENGTH}
              settings={settings}
              onChange={save}
              failure={failure("turnLength")}
              changed={changed("turnLength")}
              sortLabels
            />
          </div>
        </PortraitCollapsible>

        <PortraitCollapsible title="Romance" defaultOpen={false}>
          <div className="space-y-7 portrait-play:space-y-5">
            <p className="text-sm text-muted">
              Romance is for adults 18+. Intimacy stays within the heat level you pick.
            </p>
            <RomancePairingPolicyHint settings={settings} />
            <OptionGroup
              name="loveInterestMode"
              options={LOVE_INTEREST_MODE}
              settings={settings}
              onChange={save}
              failure={failure("loveInterestMode")}
              changed={changed("loveInterestMode")}
              sortLabels
            />
            <OptionGroup
              name="romancePacing"
              options={ROMANCE_PACING}
              settings={settings}
              onChange={save}
              failure={failure("romancePacing")}
              changed={changed("romancePacing")}
              sortLabels
            />
          </div>
        </PortraitCollapsible>
      </div>
    </>
  );
}

function ReadOnlyStoryMode({ settings }: { settings: WorldSettings }) {
  const option = STORY_MODE[settings.storyMode];
  return (
    <ReadOnlySettingCard
      title={SETTING_NAMES.storyMode}
      description={option.description}
      value={describeSetting("storyMode", settings)}
    />
  );
}

function ReadOnlyHeatLevel({ settings }: { settings: WorldSettings }) {
  const option = HEAT_LEVEL[settings.heatLevel];
  return (
    <ReadOnlySettingCard
      title={SETTING_NAMES.heatLevel}
      description={option.description}
      value={describeSetting("heatLevel", settings)}
    />
  );
}

function ReadOnlyTwistReveal({ settings }: { settings: WorldSettings }) {
  const mode = TWIST_REVEAL_MODE[settings.twistRevealMode];
  const earn =
    settings.twistRevealMode === "plain_sight" ? null : TWIST_REVEAL_EARN[settings.twistRevealEarn];
  const note =
    settings.twistRevealMode === "shape_hint" && settings.twistRevealNote.trim()
      ? settings.twistRevealNote.trim()
      : null;
  return (
    <div className="rounded-lg border border-line bg-canvas p-3">
      <p className="font-medium">{SETTING_NAMES.twistRevealMode}</p>
      <p className="text-sm text-muted">{mode.description}</p>
      <p className="mt-1 text-sm">{mode.label}</p>
      {earn ? (
        <p className="mt-2 text-sm text-muted">
          {SETTING_NAMES.twistRevealEarn}: {earn.label}
        </p>
      ) : null}
      {note ? (
        <p className="mt-2 text-sm text-muted">
          {SETTING_NAMES.twistRevealNote}: {note}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-muted">
        Set when you created this world and cannot be changed. The sealed beat itself never appears
        here.
      </p>
    </div>
  );
}

function ReadOnlySettingCard({
  title,
  description,
  value,
}: {
  title: string;
  description: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-3">
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted">{description}</p>
      <p className="mt-1 text-sm">{value}</p>
      <p className="mt-2 text-xs text-muted">
        Set when you created this world and cannot be changed.
      </p>
    </div>
  );
}

function OptionGroup<
  Name extends
    | "rngFrequency"
    | "structure"
    | "consequences"
    | "turnLength"
    | "readingLevel"
    | "romancePacing"
    | "loveInterestMode",
>({
  name,
  options,
  settings,
  onChange,
  failure,
  changed,
  sortLabels = false,
}: {
  name: Name;
  options: Record<WorldSettings[Name], { label: string; description: string }>;
  settings: WorldSettings;
  onChange: (name: Name, value: WorldSettings[Name]) => void;
  failure: ReactNode;
  changed: boolean;
  sortLabels?: boolean;
}) {
  const id = useId();
  let entries = Object.entries(options) as [
    WorldSettings[Name],
    { label: string; description: string },
  ][];
  if (sortLabels) {
    entries = [...entries].sort((a, b) => a[1].label.localeCompare(b[1].label));
  }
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
      <div className="mt-2 flex flex-col gap-2">
        {[...TONE_PRESETS]
          .sort((a, b) => a.localeCompare(b))
          .map((tonePreset) => (
            <button
              key={tonePreset}
              type="button"
              aria-pressed={tone === tonePreset}
              onClick={() => commit(tonePreset)}
              className="flex min-h-11 flex-col items-start rounded-lg border border-line bg-surface px-3 py-2.5 text-start aria-pressed:border-accent aria-pressed:bg-accent/15"
            >
              <span className="text-sm font-medium">{tonePreset}</span>
              <span className="text-sm text-muted">{TONE_PRESET_DESCRIPTIONS[tonePreset]}</span>
            </button>
          ))}
      </div>
      <TonePreviewField preset={preset} tone={previewTone} disabled={!previewTone.trim()} />
    </div>
  );
}
