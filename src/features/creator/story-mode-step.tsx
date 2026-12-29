import type { StoryMode } from "@/contracts";
import { ChangedMarker } from "@/features/rules/changed-marker";
import { isRuleChangedFromPreset } from "@/features/rules/preset-diff";
import { changeSettings } from "./draft";
import { CHOICE } from "./fields";
import { STORY_MODES } from "./options";
import type { StepProps } from "./creator-wizard";

export function StoryModeStep({ draft, onChange }: StepProps) {
  const { settings, preset } = draft;
  const changed = isRuleChangedFromPreset(preset, settings, "storyMode");

  return (
    <fieldset>
      <legend className="mb-2 font-medium">
        Story mode
        <ChangedMarker changed={changed} />
      </legend>
      <p className="mb-3 text-sm leading-relaxed text-muted">
        Choose what this world emphasizes. You can change rules later, but story mode stays fixed
        after creation.
      </p>
      <div className="flex flex-col gap-2">
        {STORY_MODES.map((option) => (
          <label key={option.value} className={`${CHOICE} flex flex-col px-4 py-3`}>
            <input
              type="radio"
              name="storyMode"
              value={option.value}
              checked={settings.storyMode === option.value}
              onChange={() => onChange(changeSettings(draft, { storyMode: option.value }))}
              className="sr-only"
            />
            <span className="font-medium">{option.label}</span>
            <span className="mt-0.5 text-sm text-muted">{option.description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function storyModeCardLabel(mode: StoryMode): string {
  return STORY_MODES.find((entry) => entry.value === mode)!.label;
}
