"use client";

import { useId } from "react";
import { modelUsageTierSchema, type ModelUsageTier } from "@/contracts";
import { MODEL_USAGE } from "./setting-options";

const TIERS = [1, 2, 3] as const satisfies readonly ModelUsageTier[];

const TRACK =
  "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-muted/40 [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-muted/40";
const THUMB =
  "[&::-webkit-slider-thumb]:-mt-[9px] [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent";

/**
 * Eco, Balanced or Rich. It holds no state and saves nothing, so the play view can
 * use it for a one-turn override and World Settings for the saved value.
 */
export function ModelUsageSlider({
  value,
  onChange,
  disabled,
}: {
  value: ModelUsageTier;
  onChange: (tier: ModelUsageTier) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        Model usage
      </label>
      <input
        id={id}
        type="range"
        min={1}
        max={3}
        step={1}
        value={value}
        disabled={disabled}
        aria-valuetext={MODEL_USAGE[value].label}
        onChange={(event) => onChange(modelUsageTierSchema.parse(event.target.valueAsNumber))}
        className={`h-11 w-full cursor-pointer appearance-none rounded-lg bg-transparent disabled:cursor-default disabled:opacity-50 ${TRACK} ${THUMB}`}
      />
      {/* Shortcuts for a pointer. Keyboards and screen readers use the slider itself. */}
      <div aria-hidden className="-mt-2 grid grid-cols-3 text-sm text-muted">
        {TIERS.map((tier) => (
          <span
            key={tier}
            onClick={() => !disabled && tier !== value && onChange(tier)}
            className={`flex min-h-11 cursor-pointer items-center first:justify-start last:justify-end even:justify-center ${tier === value ? "font-medium text-ink" : ""}`}
          >
            {MODEL_USAGE[tier].label}
          </span>
        ))}
      </div>
    </div>
  );
}
