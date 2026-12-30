import { Info } from "lucide-react";
import type { PoolTrait } from "./trait-pools";

export function TraitChip({
  trait,
  isChosen,
  disabled,
  isDetailOpen,
  showDiceModifier,
  onToggle,
  onShowDetail,
}: {
  trait: PoolTrait;
  isChosen: boolean;
  disabled: boolean;
  isDetailOpen: boolean;
  showDiceModifier: boolean;
  onToggle: () => void;
  onShowDetail: () => void;
}) {
  const signed = trait.type === "flaw" ? "−2" : "+2";
  return (
    <span className="inline-flex max-w-full items-stretch rounded-full border border-line bg-surface text-sm font-medium has-aria-pressed:border-accent has-aria-pressed:bg-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent">
      <button
        type="button"
        aria-pressed={isChosen}
        disabled={disabled}
        onClick={onToggle}
        className="min-h-11 max-w-full rounded-l-full px-4 wrap-anywhere disabled:opacity-45"
      >
        {trait.name}
        {showDiceModifier ? ` (${signed})` : ""}
      </button>
      <button
        type="button"
        aria-label={`About ${trait.name}`}
        aria-expanded={isDetailOpen}
        onClick={onShowDetail}
        className="flex min-h-11 w-11 shrink-0 items-center justify-center rounded-r-full border-l border-line"
      >
        <Info aria-hidden className="size-4 text-muted" />
      </button>
    </span>
  );
}

export function TraitDetail({
  trait,
  showDiceModifier,
}: {
  trait: PoolTrait;
  showDiceModifier: boolean;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface p-3 text-sm leading-relaxed">
      <p className="font-medium">
        {trait.name}
        {showDiceModifier ? ` (${trait.type === "flaw" ? "−2" : "+2"})` : ""}
      </p>
      <p className="mt-1 text-muted">{trait.npcReaction}</p>
      <p className="mt-1 text-muted">{trait.downside}</p>
    </div>
  );
}
