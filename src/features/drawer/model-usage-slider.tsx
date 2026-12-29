"use client";

import { useId } from "react";
import type { ModelUsageStop } from "@/contracts";
import { ChangedMarker } from "@/features/rules/changed-marker";
import {
  MODEL_USAGE,
  MODEL_USAGE_STOPS,
  modelUsageStopFromIndex,
  modelUsageStopIndex,
} from "@/features/creator/options";

const TRACK =
  "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-muted/40 [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-muted/40";
const THUMB =
  "[&::-webkit-slider-thumb]:-mt-[9px] [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent";

/**
 * Saver through Max. It holds no state and saves nothing, so the play view can
 * use it for a one-turn override and World Settings for the saved value.
 */
export function ModelUsageSlider({
  value,
  onChange,
  disabled,
  changed,
}: {
  value: ModelUsageStop;
  onChange: (stop: ModelUsageStop) => void;
  disabled?: boolean;
  changed?: boolean;
}) {
  const id = useId();
  const index = modelUsageStopIndex(value);
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        Model usage
        <ChangedMarker changed={changed === true} />
      </label>
      <input
        id={id}
        type="range"
        min={1}
        max={MODEL_USAGE_STOPS.length}
        step={1}
        value={index}
        disabled={disabled}
        aria-valuetext={MODEL_USAGE[value].label}
        onChange={(event) => onChange(modelUsageStopFromIndex(event.target.valueAsNumber))}
        className={`h-11 w-full cursor-pointer appearance-none rounded-lg bg-transparent disabled:cursor-default disabled:opacity-50 ${TRACK} ${THUMB}`}
      />
      <div
        aria-hidden
        className={`-mt-2 grid grid-cols-${MODEL_USAGE_STOPS.length} text-sm text-muted`}
        style={{ gridTemplateColumns: `repeat(${MODEL_USAGE_STOPS.length}, minmax(0, 1fr))` }}
      >
        {MODEL_USAGE_STOPS.map((stop) => (
          <span
            key={stop}
            onClick={() => !disabled && stop !== value && onChange(stop)}
            className={`flex min-h-11 cursor-pointer items-center first:justify-start last:justify-end even:justify-center ${stop === value ? "font-medium text-ink" : ""}`}
          >
            {MODEL_USAGE[stop].label}
          </span>
        ))}
      </div>
    </div>
  );
}
