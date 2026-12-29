import type { ModelUsageMeter } from "@/contracts";

/** Monthly Model Usage budget for the signed-in account (not per world). */
export function ModelUsageMeter({ meter }: { meter: ModelUsageMeter }) {
  const percent = Math.min(100, Math.round((meter.usedUnits / meter.budgetUnits) * 100));
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">Monthly model usage</span>
        <span className="text-muted tabular-nums">
          {meter.usedUnits} / {meter.budgetUnits} units
        </span>
      </div>
      <p className="mt-0.5 text-xs text-muted">{meter.periodLabel}</p>
      <div
        role="meter"
        aria-label="Monthly model usage budget"
        aria-valuemin={0}
        aria-valuemax={meter.budgetUnits}
        aria-valuenow={meter.usedUnits}
        aria-valuetext={`${meter.usedUnits} of ${meter.budgetUnits} units used in ${meter.periodLabel}`}
        className="relative mt-1.5 h-2 rounded-full bg-line"
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-accent"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
