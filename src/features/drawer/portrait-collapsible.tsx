"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

/**
 * Collapsible block on mobile portrait play only. Desktop and landscape stay expanded
 * with a plain heading.
 */
export function PortraitCollapsible({
  title,
  subtitle,
  defaultOpen = true,
  openWhen,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  /** When true, expands on portrait (e.g. narration highlight). */
  openWhen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const expanded = open || openWhen === true;

  return (
    <section className={className}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="hidden min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-left portrait-play:flex"
      >
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink">{title}</span>
          {subtitle ? <span className="block text-xs text-muted">{subtitle}</span> : null}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      <h4 className="mb-2 text-sm font-medium tracking-wide text-muted uppercase portrait-play:hidden">
        {title}
      </h4>
      <div id={panelId} className={expanded ? undefined : "portrait-play:hidden"}>
        {children}
      </div>
    </section>
  );
}
