import type { RollResult } from "@/contracts";
import { RollPill } from "./roll-pill";

export function RollReveal({
  roll,
  revealed,
  onReveal,
}: {
  roll: RollResult;
  revealed: boolean;
  onReveal: () => void;
}) {
  if (revealed) return <RollPill roll={roll} />;

  return (
    <button
      type="button"
      onClick={onReveal}
      className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 font-sans text-base text-ink"
      aria-label="Tap to roll the d20"
    >
      <span className="text-2xl" aria-hidden>
        🎲
      </span>
      <span>Tap to roll</span>
    </button>
  );
}
