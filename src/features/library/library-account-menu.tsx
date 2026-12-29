"use client";

import { LogOut, User } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const LIBRARY_LABEL = {
  primary: "Primary library",
  partner: "Partner library",
} as const;

export function LibraryAccountMenu({ userId }: { userId: keyof typeof LIBRARY_LABEL }) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className="hover:text-foreground inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-muted hover:border-accent"
      >
        <User aria-hidden className="size-[18px]" />
        <span className="sr-only">Account</span>
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute end-0 top-[calc(100%+0.5rem)] z-20 w-56 rounded-xl border border-line bg-canvas p-2 shadow-lg"
        >
          <p className="px-2 py-1.5 text-xs font-medium tracking-wide text-muted uppercase">
            Signed in
          </p>
          <p className="px-2 pb-2 text-sm font-medium">{LIBRARY_LABEL[userId]}</p>
          <form method="post" action="/api/sign-out" role="none">
            <button
              type="submit"
              role="menuitem"
              className="text-foreground flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-surface"
            >
              <LogOut aria-hidden className="size-4 text-muted" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
