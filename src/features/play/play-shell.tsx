import type { ReactNode, RefObject } from "react";
import { playMainPortraitHeightClasses } from "./play-shell-layout";

/**
 * Play layout: on mobile portrait the story column keeps at least 60% of the viewport
 * and the footer scrolls inside the remaining space when expanded.
 */
export function PlayShell({
  header,
  children,
  footer,
  footerExpanded,
  mainRef,
}: {
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  footerExpanded?: boolean;
  /** Scroll container for the story column (overflow-y-auto main). */
  mainRef?: RefObject<HTMLElement | null>;
}) {
  return (
    <div className="flex min-h-dvh flex-col portrait-play:max-h-dvh portrait-play:overflow-hidden">
      <header className="sticky top-0 isolate z-20 shrink-0 border-b border-line bg-canvas pt-[env(safe-area-inset-top)] px-safe supports-[backdrop-filter]:bg-canvas/95 supports-[backdrop-filter]:backdrop-blur-md portrait-play:supports-[backdrop-filter]:bg-canvas portrait-play:supports-[backdrop-filter]:backdrop-blur-none">
        <div className="mx-auto flex min-h-14 w-full max-w-3xl items-center justify-between gap-2 px-4 py-1">
          {header}
        </div>
      </header>
      <main
        ref={mainRef}
        className={`min-h-0 flex-1 overflow-y-auto px-safe ${playMainPortraitHeightClasses(footerExpanded)}`}
      >
        <div className="mx-auto w-full max-w-3xl px-4 py-6 portrait-play:py-4">{children}</div>
      </main>
      {footer && (
        <div
          className={`sticky bottom-0 shrink-0 border-t border-line bg-canvas px-safe pb-[env(safe-area-inset-bottom)] portrait-play:overflow-y-auto ${
            footerExpanded ? "portrait-play:max-h-[40dvh]" : ""
          }`}
        >
          <div className="mx-auto w-full max-w-3xl px-4 py-3">{footer}</div>
        </div>
      )}
    </div>
  );
}
