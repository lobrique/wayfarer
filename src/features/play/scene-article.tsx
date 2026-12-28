import type { Scene } from "@/contracts";
import { RollPill } from "./roll-pill";
import { StateChangePills } from "./state-change-pills";

export function SceneArticle({
  scene,
  streamingText,
}: {
  scene: Pick<Scene, "turnNumber" | "userAction" | "roll" | "narrativeText" | "changes">;
  /** Replaces narrative while a turn is in progress. */
  streamingText?: string | null;
}) {
  const body = streamingText ?? scene.narrativeText;
  return (
    <article className="font-serif text-lg leading-relaxed">
      {scene.userAction && (
        <p className="mb-3 border-s-2 border-line ps-3 text-base text-muted italic">
          {scene.userAction}
        </p>
      )}
      {scene.roll && <RollPill roll={scene.roll} />}
      <div className="mt-3 whitespace-pre-line">{body}</div>
      {!streamingText && <StateChangePills changes={scene.changes} />}
    </article>
  );
}
