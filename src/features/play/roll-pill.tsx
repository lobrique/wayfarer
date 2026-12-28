import type { RollResult } from "@/contracts";
import { formatRollLine } from "./format";

export function RollPill({ roll }: { roll: RollResult }) {
  return (
    <p
      className="mt-3 rounded-lg border border-line bg-surface px-3 py-2 font-sans text-sm text-muted"
      aria-label={`Roll: ${formatRollLine(roll)}`}
    >
      <span aria-hidden>🎲 </span>
      {formatRollLine(roll)}
    </p>
  );
}
