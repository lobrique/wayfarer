"use client";

import { ChevronDown } from "lucide-react";
import type { Npc, Scene } from "@/contracts";
import { Fragment } from "react";
import { BeatIllustration } from "./beat-illustration";
import type { useIllustrationJob } from "./use-illustration-job";
import type { WorldSummary } from "@/contracts";
import { SceneArticle } from "./scene-article";
import { collapsedScenesSummary } from "./scene-compaction";

type IllustrationJob = ReturnType<typeof useIllustrationJob>;

export function EarlierScenesStack({
  collapsed,
  expanded,
  illustrationsEnabled,
  showOpeningCard,
  introBeatId,
  world,
  illustrationJob,
  npcs,
  onNpcPress,
  onExpandedChange,
}: {
  collapsed: Scene[];
  expanded: boolean;
  illustrationsEnabled: boolean;
  showOpeningCard: boolean;
  introBeatId: string | null;
  world: WorldSummary;
  illustrationJob: IllustrationJob;
  npcs: Npc[];
  onNpcPress: (npc: Npc) => void;
  onExpandedChange: (expanded: boolean) => void;
}) {
  const summary = collapsedScenesSummary(collapsed);

  if (!expanded) {
    return (
      <button
        type="button"
        data-testid="play-earlier-scenes-expand"
        onClick={() => onExpandedChange(true)}
        className="hidden min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm text-muted portrait-play:flex"
      >
        <span className="font-medium text-ink">{summary}</span>
        <span className="shrink-0 text-xs">
          {collapsed.length} scene{collapsed.length === 1 ? "" : "s"}
        </span>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2 portrait-play:gap-3">
      <button
        type="button"
        data-testid="play-earlier-scenes-collapse"
        onClick={() => onExpandedChange(false)}
        className="hidden min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm text-muted portrait-play:flex"
      >
        <span>Hide earlier scenes</span>
        <ChevronDown className="size-4 shrink-0 rotate-180" aria-hidden />
      </button>
      <div className="flex flex-col gap-8 portrait-play:gap-6">
        {collapsed.map((scene) => (
          <Fragment key={scene.id}>
            {illustrationsEnabled && !showOpeningCard && scene.turnNumber === 0 && introBeatId && (
              <BeatIllustration world={world} job={illustrationJob} className="mb-4" />
            )}
            <SceneArticle scene={scene} npcs={npcs} onNpcPress={onNpcPress} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}
