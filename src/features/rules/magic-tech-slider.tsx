import { MAGIC_TECH_MAX, MAGIC_TECH_MIN, magicTechShortLabel } from "@/contracts/magic-tech";
import { ChangedMarker } from "./changed-marker";

const THUMB =
  "[&::-webkit-slider-thumb]:-mt-[9px] [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent";
const TRACK =
  "[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-muted/40 [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-muted/40";

export function MagicTechSlider({
  id,
  value,
  onChange,
  changed = false,
  description = "How much magic, the uncanny, or advanced technology sits in everyday life.",
}: {
  id: string;
  value: number;
  onChange: (level: number) => void;
  changed?: boolean;
  description?: string;
}) {
  const label = magicTechShortLabel(value);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          Magic / technology
          <ChangedMarker changed={changed} />
        </label>
        <span className="text-sm font-medium text-accent">{label}</span>
      </div>
      <input
        id={id}
        type="range"
        min={MAGIC_TECH_MIN}
        max={MAGIC_TECH_MAX}
        step={5}
        value={value}
        aria-valuetext={label}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className={`mt-1 h-11 w-full cursor-pointer accent-accent ${TRACK} ${THUMB}`}
      />
      <p className="text-sm text-muted">{description}</p>
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>Mundane</span>
        <span>Wonder / tech</span>
      </div>
    </div>
  );
}
