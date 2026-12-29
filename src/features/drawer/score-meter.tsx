import { SCORE_MAX, SCORE_MIN } from "@/contracts";
import { formatScore, scoreFill } from "./score";

/** A score from -10 to +10, drawn outwards from zero in the middle. */
export function ScoreMeter({
  name,
  score,
  standing,
  axis,
}: {
  /** What is measured, for screen readers. */
  name: string;
  score: number;
  standing: string;
  /** Short axis label shown beside the standing (Trust, Affection, …). */
  axis?: string;
}) {
  const { left, width } = scoreFill(score);
  return (
    <div className={axis ? "" : "mt-3"}>
      <div aria-hidden className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">
          {axis && <span className="text-muted">{axis}</span>}
          {axis && <span aria-hidden> · </span>}
          {standing}
        </span>
        <span className="shrink-0 font-medium tabular-nums">{formatScore(score)}</span>
      </div>
      <div
        role="meter"
        aria-label={name}
        aria-valuemin={SCORE_MIN}
        aria-valuemax={SCORE_MAX}
        aria-valuenow={score}
        aria-valuetext={`${formatScore(score)}, ${standing}`}
        className="relative mt-1.5 h-2 rounded-full bg-line"
      >
        <div
          className={`absolute inset-y-0 ${score < 0 ? "rounded-l-full bg-danger" : "rounded-r-full bg-accent"}`}
          style={{ left: `${left}%`, width: `${width}%` }}
        />
        <div className="absolute -inset-y-1 left-1/2 w-0.5 -translate-x-1/2 bg-muted" />
      </div>
    </div>
  );
}
