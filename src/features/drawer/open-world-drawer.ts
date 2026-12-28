export const DRAWER_SECTIONS = [
  "character",
  "people",
  "inventory",
  "reputation",
  "settings",
  "story",
] as const;
export type DrawerSection = (typeof DRAWER_SECTIONS)[number];

const OPEN_EVENT = "wayfarer:open-world-drawer";

/**
 * Opens the drawer from anywhere on the play page, for example from a state-change
 * pill. Without a section it shows the one the player last looked at.
 *
 * To refresh what it shows after a turn or an undo, call `router.refresh()`.
 */
export function openWorldDrawer(section?: DrawerSection): void {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: section }));
}

export function onOpenWorldDrawer(open: (section?: DrawerSection) => void): () => void {
  const listener = (event: Event) =>
    open((event as CustomEvent<DrawerSection | undefined>).detail ?? undefined);
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
