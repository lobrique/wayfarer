"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import {
  formatRecentIssueTime,
  readRecentIssues,
  type RecentIssue,
} from "@/features/play/recent-issues";

/** Client-only log of recent play/API failures (sessionStorage). */
export function RecentIssuesPanel({ refreshKey }: { refreshKey: number }) {
  const [open, setOpen] = useState(false);
  const [issues, setIssues] = useState<RecentIssue[]>([]);

  useEffect(() => {
    setIssues(readRecentIssues());
  }, [refreshKey]);

  if (issues.length === 0) return null;

  return (
    <div className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-[env(safe-area-inset-bottom)]">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full min-h-11 items-center justify-between gap-2 text-left text-sm font-medium text-ink"
        aria-expanded={open}
      >
        <span>Recent issues ({issues.length})</span>
        {open ? (
          <ChevronUp aria-hidden className="size-4 shrink-0 text-muted" />
        ) : (
          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
        )}
      </button>
      {open && (
        <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto overscroll-contain text-sm">
          {issues.map((issue) => (
            <li key={issue.at + issue.summary} className="rounded-lg border border-line p-2">
              <div className="flex items-baseline justify-between gap-2 text-xs text-muted">
                <time dateTime={issue.at}>{formatRecentIssueTime(issue.at)}</time>
                <span>{issue.retryable ? "Retry" : "No retry"}</span>
              </div>
              <p className="mt-1 leading-snug text-ink">{issue.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}