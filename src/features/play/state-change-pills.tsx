import type { Npc, StateChange } from "@/contracts";
import { openWorldDrawer, type DrawerSection } from "@/features/drawer/open-world-drawer";
import {
  filterStateChangesForDisplay,
  formatNpcMetLiveAnnouncement,
  formatStateChange,
} from "./format";
import { npcForStateChange, stateChangePillClassName } from "./state-change-pill-style";

function sectionFor(change: StateChange): DrawerSection | null {
  switch (change.kind) {
    case "npc_met":
    case "relationship":
      return "people";
    case "item_gained":
    case "item_lost":
    case "faction_met":
    case "reputation":
    case "location":
    case "status":
    case "coin":
      return "you";
    case "world_ended":
      return null;
  }
}

function highlightName(change: StateChange): string | undefined {
  switch (change.kind) {
    case "npc_met":
    case "relationship":
    case "item_gained":
    case "item_lost":
    case "faction_met":
    case "reputation":
      return change.name;
    default:
      return undefined;
  }
}

export function StateChangePills({
  changes,
  npcs = [],
}: {
  changes: StateChange[];
  npcs?: readonly Npc[];
}) {
  const visible = filterStateChangesForDisplay(changes);
  if (visible.length === 0) return null;
  const meetAnnouncements = visible.filter(
    (change): change is Extract<StateChange, { kind: "npc_met" }> => change.kind === "npc_met",
  );
  return (
    <>
      {meetAnnouncements.length > 0 && (
        <p className="sr-only" role="status" aria-live="polite">
          {meetAnnouncements.map(formatNpcMetLiveAnnouncement).join(" ")}
        </p>
      )}
      <ul
        className="-mx-1 mt-3 flex flex-wrap gap-2 px-1 portrait-play:overflow-visible"
        aria-label="What changed"
      >
        {visible.map((change, index) => {
          const section = sectionFor(change);
          const label = formatStateChange(change);
          const npc = npcForStateChange(change, npcs);
          if (!section) {
            return (
              <li
                key={index}
                className="cursor-default rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted"
              >
                {label}
              </li>
            );
          }
          return (
            <li key={index}>
              <button
                type="button"
                data-testid={
                  change.kind === "npc_met"
                    ? `state-pill-npc-met-${change.name.replace(/\s+/g, "-")}`
                    : change.kind === "relationship"
                      ? `state-pill-relationship-${change.name.replace(/\s+/g, "-")}`
                      : undefined
                }
                onClick={() => openWorldDrawer(section, highlightName(change))}
                className={stateChangePillClassName(change, npc)}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
