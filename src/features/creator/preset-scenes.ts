import type { WorldPreset } from "@/contracts";

/**
 * One character per block: m for shapes, a for lights, s for ground, i for sky.
 * The middle eight columns must read on their own, because small cards crop to them.
 */
export const PRESET_SCENES: Record<WorldPreset, readonly string[]> = {
  low_magic_frontier: [
    "                        ",
    "   m          ii     m  ",
    "  mmm     m   ii    mmm ",
    " mmmmm   mmm       mmmmm",
    "mmmmmmm mmmmm m   mmmmmm",
    "mmmmmmmmmmmmmmam  mmmmmm",
    "ssssssssssssssssssssssss",
  ],
  cyberpunk_noir: [
    "   mm         m         ",
    "   mm   mmm   m    mm   ",
    "  mmam  mam  mmm   mam  ",
    "  mmmm  mmm  mam  mmmm  ",
    " mmamm mmam mmmmm mamm m",
    "mmmmmmmmmmmmmamammmmmmam",
    "ssssssssssssssssssssssss",
  ],
  deep_space_drift: [
    "   i       i        i   ",
    "       i      i   i     ",
    " i       mm         i   ",
    "    i   ammmmm    i     ",
    "        ammamam        i",
    "  i      mm      i      ",
    "      i        i     i  ",
  ],
  modern_slice_of_life: [
    "                        ",
    "     m      m        m  ",
    "    mmm    mmm      mmm ",
    "   mmmmm  mmmmm    mmmmm",
    "    mam  mmmmmmm    mam ",
    "    mmm   mamam     mmm ",
    "ssssssssssssssssssssssss",
  ],
  starlight_academy: [
    "  i    i      i  i    i ",
    "      i  i        i     ",
    "   mmm      mmm    mmm  ",
    "  mmmmm    mmmmm  mmmmm ",
    " mmmmmmm  mmmmmmmammmmm ",
    " mmmmmmmmmmmmmmmmmmmmmm ",
    "ssssssssssssssssssssssss",
  ],
  rose_hall_university: [
    "                        ",
    "    m         m      m  ",
    "   mam       mam    mam ",
    "  mmmmm     mmmmm  mmmmm",
    "   mam   a  mam am  mam ",
    "    a    aa    aa    a  ",
    "ssssssssssssssssssssssss",
  ],
  arcane_collegium: [
    "       a       a        ",
    "      mam     mam       ",
    "     mmmmm   mmmmm      ",
    "    mmmammm mmmammm     ",
    "   mmmmmmmmmmmmmmmmm    ",
    "  mmmmmmmmmmmmmmmmmm    ",
    "ssssssssssssssssssssssss",
  ],
  fake_dating_semester: [
    "                        ",
    "      m          m      ",
    "     mam   a    mam     ",
    "      m    aa    m      ",
    "     mmm        mmm     ",
    "    mmmmm m  m mmmmm    ",
    "ssssssssssssssssssssssss",
  ],
  shogun_academy: [
    "                        ",
    "         mmm            ",
    "        mmmmm           ",
    "       mmmammm          ",
    "      mmmmmmmmm         ",
    " m   mmmmmmmmmmm   m    ",
    "ssssssssssssssssssssssss",
  ],
  academy_of_houses: [
    "  m       m       m     ",
    " mmm     mmm     mmm    ",
    "mamam   mamam   mamam   ",
    "mmmmmmmmmmmmmmmmmmmmmmm",
    " mmmmm mmmmm mmmmm mmm  ",
    "  mmm   mmm   mmm   mmm ",
    "ssssssssssssssssssssssss",
  ],
  custom: [
    "                        ",
    "                        ",
    "           aa           ",
    "           aa           ",
    "                        ",
    "                        ",
    "s s s s s s s s s s s s ",
  ],
};

export const SCENE_BLOCK_FILL: Record<string, string> = {
  m: "fill-line",
  a: "fill-accent",
  s: "fill-accent/35",
  i: "fill-muted",
};
