import type { ReactNode } from "react";

/** Header, scrolling body and an optional bar pinned to the bottom, inside the phone's safe areas. */
export function AppShell({
  header,
  children,
  footer,
}: {
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas pt-[env(safe-area-inset-top)] px-safe">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4">
          {header}
        </div>
      </header>
      <main className="flex-1 px-safe">
        <div className="mx-auto w-full max-w-3xl px-4 py-6">{children}</div>
      </main>
      {footer && (
        <div className="sticky bottom-0 border-t border-line bg-canvas px-safe pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto w-full max-w-3xl px-4 py-3">{footer}</div>
        </div>
      )}
    </div>
  );
}
