/** Shared chrome for creator step footers (wizard, welcome). */
export const CREATOR_FOOTER_CHROME =
  "z-20 border-t border-line bg-canvas px-safe pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(0,0,0,0.08)] supports-[backdrop-filter]:bg-canvas/98 supports-[backdrop-filter]:backdrop-blur-md";

/**
 * Portrait play: sticky footer in the creator flex column (see AppShell `portraitPinFooter`).
 * Wider viewports: viewport-fixed bar while the document scrolls.
 */
export const CREATOR_FOOTER_POSITION = [
  "fixed inset-x-0 bottom-0",
  "portrait-play:relative portrait-play:inset-auto portrait-play:sticky portrait-play:bottom-0 portrait-play:shrink-0",
  CREATOR_FOOTER_CHROME,
].join(" ");
