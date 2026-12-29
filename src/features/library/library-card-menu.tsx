"use client";

import { Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

export function LibraryCardMenu({
  worldTitle,
  disabled,
  onRename,
  onDuplicate,
  onDelete,
}: {
  worldTitle: string;
  disabled: boolean;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const choose = (action: () => void) => (event: React.MouseEvent | React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    action();
  };

  return (
    <div ref={rootRef} className="absolute end-2 top-2 z-20">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-surface/90 text-muted backdrop-blur-sm hover:border-accent hover:text-ink disabled:opacity-50"
      >
        <MoreHorizontal aria-hidden className="size-5" />
        <span className="sr-only">Actions for {worldTitle}</span>
      </button>
      {open ? (
        <ul
          id={id}
          role="menu"
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute end-0 mt-1 min-w-44 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-lg"
        >
          <li role="none">
            <button
              type="button"
              role="menuitem"
              className="flex min-h-11 w-full items-center gap-3 px-4 text-start text-sm hover:bg-accent/10"
              onClick={choose(onRename)}
            >
              <Pencil aria-hidden className="size-4 shrink-0" />
              Rename
            </button>
          </li>
          <li role="none">
            <button
              type="button"
              role="menuitem"
              className="flex min-h-11 w-full items-center gap-3 px-4 text-start text-sm hover:bg-accent/10"
              onClick={choose(onDuplicate)}
            >
              <Copy aria-hidden className="size-4 shrink-0" />
              Duplicate
            </button>
          </li>
          <li role="none">
            <button
              type="button"
              role="menuitem"
              className="flex min-h-11 w-full items-center gap-3 px-4 text-start text-sm text-danger hover:bg-danger/10"
              onClick={choose(onDelete)}
            >
              <Trash2 aria-hidden className="size-4 shrink-0" />
              Delete
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
