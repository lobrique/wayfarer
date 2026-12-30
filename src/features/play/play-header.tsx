import type { WorldSummary } from "@/contracts";

/** Title plus a compact in-world status line for the play shell. */
export function PlayHeader({ world }: { world: WorldSummary }) {
  const turnLabel =
    world.turnCount === 0 ? "Opening scene" : `Turn ${world.turnCount.toLocaleString()}`;

  return (
    <div className="max-w-full min-w-0 flex-1 overflow-hidden">
      <h1 className="truncate font-serif text-lg font-semibold tracking-tight portrait-play:text-[1.0625rem] portrait-play:font-medium">
        {world.title}
      </h1>
      <p
        className="line-clamp-2 text-xs leading-snug text-muted portrait-play:line-clamp-2 portrait-play:text-[0.8125rem]"
        data-testid="play-header-status"
      >
        {world.currentLocation}
        <span aria-hidden> · </span>
        {world.currentTimeLabel}
        <span aria-hidden> · </span>
        {turnLabel}
      </p>
    </div>
  );
}
