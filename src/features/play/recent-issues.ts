import type { ApiErrorBody, ApiErrorCode } from "@/contracts";
import { summarizePlayerError } from "@/features/player-error-copy";

const STORAGE_KEY = "wayfarer:recent-issues";
const MAX_ISSUES = 10;

export type RecentIssue = {
  at: string;
  summary: string;
  retryable: boolean;
  code: ApiErrorCode;
};

/** Session-only ring buffer for Luke's on-device debugging. */
export function recordRecentIssue(error: ApiErrorBody, context?: string): void {
  if (typeof sessionStorage === "undefined") return;
  try {
    const issues = readRecentIssues();
    const entry: RecentIssue = {
      at: new Date().toISOString(),
      summary: summarizePlayerError(error, context),
      retryable: error.retryable,
      code: error.code,
    };
    const next = [entry, ...issues].slice(0, MAX_ISSUES);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or quota — ignore.
  }
}

export function readRecentIssues(): RecentIssue[] {
  if (typeof sessionStorage === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRecentIssue);
  } catch {
    return [];
  }
}

export function formatRecentIssueTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isRecentIssue(value: unknown): value is RecentIssue {
  if (!value || typeof value !== "object") return false;
  const issue = value as RecentIssue;
  return (
    typeof issue.at === "string" &&
    typeof issue.summary === "string" &&
    typeof issue.retryable === "boolean" &&
    typeof issue.code === "string"
  );
}
