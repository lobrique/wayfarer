import type { Scene } from "@/contracts";
import { RollPill } from "./roll-pill";
import { RollReveal } from "./roll-reveal";
import { StateChangePills } from "./state-change-pills";
import { shouldBufferNarration } from "./tap-to-roll";

export function SceneArticle({
  scene,
  streamingText,
  tapToRoll = false,
  rollRevealed = true,
  onRevealRoll,
}: {
  scene: Pick<Scene, "turnNumber" | "userAction" | "roll" | "narrativeText" | "changes">;
  /** Replaces narrative while a turn is in progress. */
  streamingText?: string | null;
  /** When set, a pending roll can wait for the player to tap before narration shows. */
  tapToRoll?: boolean;
  rollRevealed?: boolean;
  onRevealRoll?: () => void;
}) {
  const buffering = shouldBufferNarration(tapToRoll, scene.roll, rollRevealed);
  const body = buffering ? (streamingText ?? "") : (streamingText ?? scene.narrativeText);
  const rollUi =
    scene.roll &&
    (tapToRoll && onRevealRoll ? (
      <RollReveal roll={scene.roll} revealed={rollRevealed} onReveal={onRevealRoll} />
    ) : (
      <RollPill roll={scene.roll} />
    ));

  return (
    <article className="prose-story">
      {scene.userAction && (
        <p className="mb-3 border-s-2 border-line ps-3 text-base text-muted italic">
          {scene.userAction}
        </p>
      )}
      {rollUi}
      <div className="mt-3 whitespace-pre-line">{body}</div>
      {!streamingText && <StateChangePills changes={scene.changes} />}
    </article>
  );
}
