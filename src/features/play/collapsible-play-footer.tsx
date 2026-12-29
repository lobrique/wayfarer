"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

export function CollapsiblePlayFooter({
  choiceCount,
  busy,
  onExpandedChange,
  children,
}: {
  choiceCount: number;
  busy: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  children: ReactNode;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(true);
  const canCollapse = choiceCount > 0;

  const setExpanded = (next: boolean) => {
    setOpen(next);
    onExpandedChange?.(next);
  };

  if (!canCollapse) {
    return <div className="flex flex-col gap-3">{children}</div>;
  }

  const summary =
    choiceCount === 1
      ? "1 choice · Or write your own"
      : `${choiceCount} choices · Or write your own`;

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        aria-expanded={open}
        aria-controls={panelId}
        data-testid="play-footer-toggle"
        onClick={() => setExpanded(!open)}
        className="hidden min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 text-sm disabled:opacity-50 portrait-play:inline-flex"
      >
        <span>{open ? "Hide choices" : summary}</span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      <div id={panelId} className={`flex flex-col gap-3 ${open ? "" : "portrait-play:hidden"}`}>
        {children}
      </div>
    </div>
  );
}
