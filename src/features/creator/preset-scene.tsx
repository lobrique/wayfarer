import type { WorldPreset } from "@/contracts";
import { PRESET_SCENES, SCENE_BLOCK_FILL } from "./preset-scenes";

/** A small landscape built from blocks, in the colours of the current theme. */
export function PresetScene({ preset, className }: { preset: WorldPreset; className?: string }) {
  const rows = PRESET_SCENES[preset];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${rows[0]!.length} ${rows.length}`}
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className={`bg-canvas ${className ?? ""}`}
    >
      {rows.flatMap((row, y) =>
        [...row].map((block, x) =>
          block === " " ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              className={SCENE_BLOCK_FILL[block]}
            />
          ),
        ),
      )}
    </svg>
  );
}
