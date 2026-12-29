import type { WorldPreset } from "@/contracts";
import { mulberry32 } from "@/features/creator/trait-shuffle";
import { PRESET_SCENES } from "@/features/creator/preset-scenes";

const SKY_ROWS = 3;

function mirrorRow(row: string): string {
  return [...row].reverse().join("");
}

function shiftRow(row: string, offset: number): string {
  if (offset === 0) return row;
  const width = row.length;
  const n = ((offset % width) + width) % width;
  return row.slice(-n) + row.slice(0, -n);
}

/** Deterministic pixel banner for a world; same seed always matches. */
export function bannerSceneRows(preset: WorldPreset, bannerSeed: number): string[] {
  const base = PRESET_SCENES[preset];
  const random = mulberry32(bannerSeed);
  const mirror = random() < 0.5;
  const shift = Math.floor(random() * base[0]!.length);

  const rows = base.map((row) => {
    const shifted = shiftRow(row, shift);
    return mirror ? mirrorRow(shifted) : shifted;
  });

  const width = rows[0]!.length;
  const height = rows.length;
  const grid = rows.map((row) => [...row]);

  // Sprinkle or hide a few sky pixels so banners differ at the same preset.
  const skySlots: { x: number; y: number }[] = [];
  for (let y = 0; y < SKY_ROWS; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y]![x] === " ") skySlots.push({ x, y });
    }
  }
  const sparkleCount = 2 + Math.floor(random() * 5);
  for (let n = 0; n < sparkleCount && skySlots.length > 0; n++) {
    const idx = Math.floor(random() * skySlots.length);
    const { x, y } = skySlots.splice(idx, 1)[0]!;
    grid[y]![x] = random() < 0.35 ? "a" : "i";
  }

  for (let y = 0; y < SKY_ROWS; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y]![x] === "i" && random() < 0.12) grid[y]![x] = " ";
    }
  }

  // Nudge one accent light in the skyline.
  outer: for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y]![x] === "a") {
        const dir = random() < 0.5 ? -1 : 1;
        const nx = x + dir;
        if (nx >= 0 && nx < width && grid[y]![nx] === " ") {
          grid[y]![nx] = "a";
        }
        break outer;
      }
    }
  }

  return grid.map((row) => row.join(""));
}
