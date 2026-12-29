import { z } from "zod";

/** Theme-safe story tints map to `--npc-0` … `--npc-(NPC_COLOR_COUNT-1)` in CSS. */
export const NPC_COLOR_COUNT = 8;

export const npcColorIndexSchema = z
  .number()
  .int()
  .min(0)
  .max(NPC_COLOR_COUNT - 1);
