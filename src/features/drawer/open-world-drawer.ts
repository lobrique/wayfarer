export const DRAWER_SECTIONS = ["you", "people", "story", "settings"] as const;
export type DrawerSection = (typeof DRAWER_SECTIONS)[number];

/** Pre–P2 section ids still accepted from play pills and older callers. */
const LEGACY_DRAWER_SECTIONS = {
  character: "you",
  inventory: "you",
  reputation: "you",
} as const satisfies Record<string, DrawerSection>;

export function normalizeDrawerSection(
  section: string | undefined,
): DrawerSection | undefined {
  if (section === undefined) return undefined;
  if ((DRAWER_SECTIONS as readonly string[]).includes(section)) return section as DrawerSection;
  return LEGACY_DRAWER_SECTIONS[section as keyof typeof LEGACY_DRAWER_SECTIONS];
}

/** Event detail: a section id (legacy names ok) or section plus an optional row name to highlight. */
export type OpenWorldDrawerDetail =
  | string
  | { section?: string; highlight?: string };

export type OpenWorldDrawerRequest = {
  section?: DrawerSection;
  highlight?: string;
};

const OPEN_EVENT = "wayfarer:open-world-drawer";

export function parseOpenWorldDrawerDetail(
  detail: OpenWorldDrawerDetail | undefined,
): OpenWorldDrawerRequest {
  if (detail === undefined) return {};
  if (typeof detail === "string") {
    return { section: normalizeDrawerSection(detail) };
  }
  return { section: normalizeDrawerSection(detail.section), highlight: detail.highlight };
}

/**
 * Opens the drawer from anywhere on the play page, for example from a state-change
 * pill. Without a section it shows the one the player last looked at. Pass
 * `highlight` to scroll to a matching row in people or under You (inventory or reputation).
 *
 * To refresh what it shows after a turn or an undo, call `router.refresh()`.
 */
export function openWorldDrawer(section?: DrawerSection, highlight?: string): void {
  let detail: OpenWorldDrawerDetail | undefined;
  if (section !== undefined || highlight !== undefined) {
    detail = highlight ? { section, highlight } : section;
  }
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail }));
}

export function onOpenWorldDrawer(open: (request: OpenWorldDrawerRequest) => void): () => void {
  const listener = (event: Event) =>
    open(parseOpenWorldDrawerDetail((event as CustomEvent<OpenWorldDrawerDetail>).detail));
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}
