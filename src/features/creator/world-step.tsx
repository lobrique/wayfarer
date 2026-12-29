import type { RngFrequency, WorldPreset } from "@/contracts";
import { Shuffle } from "lucide-react";
import { choosePreset, editDraft, reshuffleTitle } from "./draft";
import { CHOICE, FieldError, INPUT, OptionGroup } from "./fields";
import { CONSEQUENCES, PRESETS, STRUCTURES, type Option } from "./options";
import { PresetScene } from "./preset-scene";
import type { StepProps } from "./world-creator";

const PREMISE_MODES: readonly Option<"surprise" | "own">[] = [
  { value: "surprise", label: "Surprise Me", description: "You find out when you get there." },
  { value: "own", label: "My Own Premise" },
];

const DICE_SUMMARY: Record<RngFrequency, string> = {
  off: "no dice",
  key_moments: "dice at key moments",
  frequent: "frequent dice",
};

const labelOf = <T extends string>(options: readonly Option<T>[], value: T) =>
  options.find((option) => option.value === value)!.label;

export function WorldStep({ draft, onChange, errors }: StepProps) {
  const { settings } = draft;

  return (
    <>
      <fieldset>
        <legend className="mb-2 font-medium">World preset</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PRESETS.map((preset) => (
            <PresetCard
              key={preset.value}
              {...preset}
              isSelected={draft.preset === preset.value}
              onSelect={(value) => onChange(choosePreset(draft, value))}
            />
          ))}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Rules: {settings.tone || "your own tone"}, {labelOf(STRUCTURES, settings.structure)},{" "}
          {labelOf(CONSEQUENCES, settings.consequences)} consequences,{" "}
          {DICE_SUMMARY[settings.rngFrequency]}. Change any of them in Rules.
        </p>
      </fieldset>

      <div>
        <label htmlFor="field-title" className="mb-2 block font-medium">
          World title
        </label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <input
            id="field-title"
            aria-label="World title"
            value={draft.title}
            onChange={(event) => onChange(editDraft(draft, { title: event.target.value }))}
            maxLength={80}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="next"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "error-title" : undefined}
            className={`${INPUT} h-12 min-w-0 flex-1 font-serif text-lg`}
          />
          <button
            type="button"
            onClick={() => onChange(reshuffleTitle(draft))}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium"
          >
            <Shuffle aria-hidden className="size-4" />
            Shuffle title
          </button>
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Shown in your library. Must be unique in this account.
        </p>
        {errors.title && <FieldError id="error-title">{errors.title}</FieldError>}
      </div>

      <div>
        <OptionGroup
          legend="Opening premise"
          name="premise-mode"
          options={PREMISE_MODES}
          value={draft.hasOwnPremise ? "own" : "surprise"}
          onChange={(mode) => onChange(editDraft(draft, { hasOwnPremise: mode === "own" }))}
        />
        {draft.hasOwnPremise && (
          <div className="mt-3">
            <textarea
              id="field-premise"
              aria-label="Your premise"
              aria-invalid={errors.premise ? true : undefined}
              aria-describedby={errors.premise ? "error-premise" : undefined}
              rows={4}
              maxLength={2000}
              value={draft.premise}
              onChange={(event) => onChange(editDraft(draft, { premise: event.target.value }))}
              placeholder="A lighthouse keeper finds the lamp already lit."
              className={`${INPUT} py-3`}
            />
            {errors.premise && <FieldError id="error-premise">{errors.premise}</FieldError>}
          </div>
        )}
      </div>
    </>
  );
}

function PresetCard({
  value,
  label,
  description,
  isSelected,
  onSelect,
}: {
  value: WorldPreset;
  label: string;
  description: string;
  isSelected: boolean;
  onSelect: (value: WorldPreset) => void;
}) {
  return (
    <label className={`${CHOICE} flex flex-col overflow-hidden sm:flex-row sm:items-stretch`}>
      <input
        type="radio"
        name="preset"
        value={value}
        checked={isSelected}
        onChange={() => onSelect(value)}
        className="sr-only"
      />
      <PresetScene
        preset={value}
        className="h-24 w-full shrink-0 sm:h-auto sm:w-24 @max-sm:max-h-28"
      />
      <span className="flex min-h-0 flex-col justify-center px-3 py-3 sm:min-h-20 sm:py-2">
        <span className="font-serif text-lg leading-tight font-medium">{label}</span>
        <span className="mt-0.5 text-sm leading-snug text-muted">{description}</span>
      </span>
    </label>
  );
}
