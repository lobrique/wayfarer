import type { ReactNode } from "react";

/** Header, scrolling body and an optional bar pinned to the bottom, inside the phone's safe areas. */
export function AppShell({
  header,
  children,
  footer,
  /** Mobile portrait creator: fill the viewport and let children pin a sticky step footer. */
  portraitPinFooter = false,
}: {
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  portraitPinFooter?: boolean;
}) {
  return (
    <div
      className={
        portraitPinFooter
          ? "flex min-h-dvh flex-col portrait-play:max-h-dvh portrait-play:overflow-hidden"
          : "flex min-h-dvh flex-col"
      }
    >
      <header
        className={
          portraitPinFooter
            ? "sticky top-0 z-10 shrink-0 border-b border-line bg-canvas pt-[env(safe-area-inset-top)] px-safe"
            : "sticky top-0 z-10 border-b border-line bg-canvas pt-[env(safe-area-inset-top)] px-safe"
        }
      >
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4">
          {header}
        </div>
      </header>
      <main
        className={
          portraitPinFooter
            ? "flex min-h-0 flex-1 flex-col px-safe portrait-play:overflow-hidden"
            : "flex-1 px-safe"
        }
      >
        <div
          className={
            portraitPinFooter
              ? "mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4 py-6 portrait-play:py-4"
              : "mx-auto w-full max-w-3xl px-4 py-6"
          }
        >
          {children}
        </div>
      </main>
      {footer && (
        <div className="sticky bottom-0 border-t border-line bg-canvas px-safe pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto w-full max-w-3xl px-4 py-3">{footer}</div>
        </div>
      )}
    </div>
  );
}
