import type { Npc, Scene } from "@/contracts";
import { Fragment } from "react";
import { RollPill } from "./roll-pill";
import { RollReveal } from "./roll-reveal";
import { StateChangePills } from "./state-change-pills";
import { shouldBufferNarration } from "./tap-to-roll";
import { collapseNarrativeParagraphBreaks } from "./narrative-paragraphs";
import { tintNarrative } from "./tinted-narrative";

export function SceneArticle({
  scene,
  npcs = [],
  onNpcPress,
  streamingText,
  tapToRoll = false,
  rollRevealed = true,
  onRevealRoll,
}: {
  scene: Pick<Scene, "turnNumber" | "userAction" | "roll" | "narrativeText" | "changes">;
  npcs?: readonly Npc[];
  onNpcPress?: (npc: Npc) => void;
  /** Replaces narrative while a turn is in progress. */
  streamingText?: string | null;
  /** When set, a pending roll can wait for the player to tap before narration shows. */
  tapToRoll?: boolean;
  rollRevealed?: boolean;
  onRevealRoll?: () => void;
}) {
  const buffering = shouldBufferNarration(tapToRoll, scene.roll, rollRevealed);
  const rawBody = buffering ? (streamingText ?? "") : (streamingText ?? scene.narrativeText);
  const body = collapseNarrativeParagraphBreaks(rawBody);
  const rollUi =
    scene.roll &&
    (tapToRoll && onRevealRoll ? (
      <RollReveal roll={scene.roll} revealed={rollRevealed} onReveal={onRevealRoll} />
    ) : (
      <RollPill roll={scene.roll} />
    ));

  return (
    <article className="prose-story-reading overflow-visible">
      {scene.userAction && (
        <p className="mb-4 border-s-2 border-accent/35 ps-3 font-sans text-[0.9375rem] leading-relaxed text-muted italic portrait-play:mb-3 portrait-play:text-base">
          {scene.userAction}
        </p>
      )}
      {rollUi}
      <div className="mt-3 whitespace-pre-line">
        {onNpcPress && npcs.length > 0 && body
          ? body.split("\n").map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? "\n" : null}
                {tintNarrative(line, npcs, onNpcPress)}
              </Fragment>
            ))
          : body}
      </div>
      {!streamingText && <StateChangePills changes={scene.changes} npcs={npcs} />}
    </article>
  );
}
