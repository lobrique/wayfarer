import type { Npc } from "@/contracts";
import { npcColorClass } from "./npc-color-class";

/** Prime Video–style horizontal cast strip for whoever is in the current scene. */
export function SceneCastBar({
  npcs,
  onNpcPress,
}: {
  npcs: readonly Npc[];
  onNpcPress: (npc: Npc) => void;
}) {
  if (npcs.length === 0) return null;

  return (
    <nav
      aria-label="Cast in this scene"
      data-testid="play-scene-cast-bar"
      className="sticky top-0 z-[5] -mx-4 mb-4 border-b border-line bg-canvas/95 py-2 supports-[backdrop-filter]:backdrop-blur-sm portrait-play:static portrait-play:bg-canvas portrait-play:backdrop-blur-none"
    >
      <ul className="flex [scrollbar-width:none] list-none gap-2 overflow-x-auto overscroll-x-contain px-4 [-ms-overflow-style:none] portrait-play:px-safe [&::-webkit-scrollbar]:hidden">
        {npcs.map((npc) => (
          <li key={npc.id} className="shrink-0">
            <button
              type="button"
              data-testid={`scene-cast-${npc.id}`}
              onClick={() => onNpcPress(npc)}
              className="flex max-w-[min(11rem,42vw)] touch-manipulation items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1 text-start"
            >
              <span
                aria-hidden
                className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-canvas font-serif text-sm font-medium ${npcColorClass(npc)}`}
              >
                {npc.name.trim().charAt(0) || "?"}
              </span>
              <span className="min-w-0 truncate text-sm leading-tight font-medium">{npc.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
