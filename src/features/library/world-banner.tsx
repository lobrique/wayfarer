import type { WorldPreset } from "@/contracts";
import { SCENE_BLOCK_FILL } from "@/features/creator/preset-scenes";
import { bannerSceneRows } from "./banner-art";

/** Seeded pixel-art strip for library cards; colours follow the active theme. */
export function WorldBanner({
  preset,
  bannerSeed,
  className,
}: {
  preset: WorldPreset;
  bannerSeed: number;
  className?: string;
}) {
  const rows = bannerSceneRows(preset, bannerSeed);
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
