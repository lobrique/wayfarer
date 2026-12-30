"use client";

import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ApiErrorBody, Consequences, Scene } from "@/contracts";
import { loadEarlierScenes } from "@/features/play/load-scenes";
import { recordRecentIssue } from "@/features/play/recent-issues";
import { undoTurn } from "@/features/play/undo-turn";
import { EmptyNote, SectionHeading } from "./section-parts";

function summarizeAction(scene: Scene): string {
  const text = scene.userAction?.trim();
  if (!text) return "Opening scene";
  return text.length > 72 ? `${text.slice(0, 72)}…` : text;
}

export function TimelineSection({
  worldId,
  turnCount,
  consequences,
  undoAvailable,
  onRewound,
  onError,
}: {
  worldId: string;
  turnCount: number;
  consequences: Consequences;
  undoAvailable: boolean;
  onRewound: () => void;
  onError: (error: ApiErrorBody) => void;
}) {
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyTurn, setBusyTurn] = useState<number | null>(null);

  const showRewind = consequences !== "hardcore";
  const allowDeepRewind = consequences === "forgiving";

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      try {
        const page = await loadEarlierScenes(worldId, turnCount + 1);
        if (!cancelled) setScenes(page.scenes);
      } catch {
        if (!cancelled) {
          const error = {
            code: "internal" as const,
            message: "Could not load earlier scenes",
            retryable: true,
          };
          recordRecentIssue(error, "Codex");
          onError(error);
          setScenes([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [worldId, turnCount, onError]);

  const rewindTo = useCallback(
    async (targetTurn: number) => {
      if (busyTurn !== null || targetTurn >= turnCount || targetTurn < 0) return;
      if (!allowDeepRewind && targetTurn !== turnCount - 1) return;
      if (!undoAvailable) return;
      setBusyTurn(targetTurn);
      const result = await undoTurn(worldId, targetTurn);
      if (result.ok) {
        onRewound();
      } else {
        onError(result.error);
      }
      setBusyTurn(null);
    },
    [allowDeepRewind, busyTurn, onError, onRewound, turnCount, undoAvailable, worldId],
  );

  if (turnCount < 1) {
    return null;
  }

  const rewindable = (turn: number) =>
    showRewind && undoAvailable && turn < turnCount && (allowDeepRewind || turn === turnCount - 1);

  return (
    <section className="mt-10">
      <SectionHeading>Timeline</SectionHeading>
      <p className="mt-1 text-sm text-muted">
        {allowDeepRewind
          ? "Rewind to any earlier turn when consequences are Forgiving."
          : "You can rewind only the latest turn in this world."}
      </p>
      {loading ? (
        <EmptyNote>Loading recent turns…</EmptyNote>
      ) : scenes.length === 0 ? (
        <EmptyNote>No turns to show yet.</EmptyNote>
      ) : (
        <ol className="mt-4 divide-y divide-line">
          {scenes.map((scene) => (
            <li key={scene.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm text-muted">Turn {scene.turnNumber}</p>
                <p className="font-serif text-base">{summarizeAction(scene)}</p>
              </div>
              {rewindable(scene.turnNumber) && (
                <button
                  type="button"
                  disabled={busyTurn !== null}
                  onClick={() => void rewindTo(scene.turnNumber)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-line px-3 text-sm disabled:opacity-50"
                >
                  <RotateCcw className="size-4 shrink-0" aria-hidden />
                  {busyTurn === scene.turnNumber ? "…" : "Rewind"}
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
