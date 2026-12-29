import type { WorldSummary } from "@/contracts";

/** Title plus a compact in-world status line for the play shell. */
export function PlayHeader({ world }: { world: WorldSummary }) {
  const turnLabel =
    world.turnCount === 0 ? "Opening scene" : `Turn ${world.turnCount.toLocaleString()}`;

  return (
    <div className="min-w-0 flex-1">
      <h1 className="truncate font-serif text-lg font-semibold">{world.title}</h1>
      <p className="truncate text-xs text-muted" data-testid="play-header-status">
        {world.currentLocation}
        <span aria-hidden> · </span>
        {world.currentTimeLabel}
        <span aria-hidden> · </span>
        {turnLabel}
      </p>
    </div>
  );
}
