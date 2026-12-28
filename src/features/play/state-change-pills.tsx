import type { StateChange } from "@/contracts";
import { openWorldDrawer, type DrawerSection } from "@/features/drawer/open-world-drawer";
import { formatStateChange } from "./format";

function sectionFor(change: StateChange): DrawerSection | null {
  switch (change.kind) {
    case "npc_met":
    case "relationship":
      return "people";
    case "item_gained":
    case "item_lost":
      return "inventory";
    case "faction_met":
    case "reputation":
      return "reputation";
    case "location":
    case "status":
      return "character";
    case "world_ended":
      return null;
  }
}

export function StateChangePills({ changes }: { changes: StateChange[] }) {
  if (changes.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2" aria-label="What changed">
      {changes.map((change, index) => {
        const section = sectionFor(change);
        const label = formatStateChange(change);
        if (!section) {
          return (
            <li
              key={index}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted"
            >
              {label}
            </li>
          );
        }
        return (
          <li key={index}>
            <button
              type="button"
              onClick={() => openWorldDrawer(section)}
              className="min-h-11 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-ink"
            >
              {label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
