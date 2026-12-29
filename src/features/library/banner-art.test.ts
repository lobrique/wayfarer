import { worldPresetSchema } from "@/contracts";
import { describe, expect, it } from "vitest";
import { PRESET_SCENES } from "@/features/creator/preset-scenes";
import { bannerSceneRows } from "./banner-art";

describe("bannerSceneRows", () => {
  it("is stable for the same preset and seed", () => {
    const a = bannerSceneRows("rose_hall_university", 42_918_301);
    const b = bannerSceneRows("rose_hall_university", 42_918_301);
    expect(a).toEqual(b);
  });

  it("differs across seeds for the same preset", () => {
    const a = bannerSceneRows("fake_dating_semester", 100);
    const b = bannerSceneRows("fake_dating_semester", 101);
    expect(a).not.toEqual(b);
  });

  it.each(worldPresetSchema.options)("keeps grid size for %s", (preset) => {
    const rows = bannerSceneRows(preset, 77_777);
    const base = PRESET_SCENES[preset];
    expect(rows.length).toBe(base.length);
    expect(rows[0]!.length).toBe(base[0]!.length);
  });
});
