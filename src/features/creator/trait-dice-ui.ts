import type { WorldSettings } from "@/contracts";

/** Whether trait +/- modifiers appear in the creator and apply on dice rolls. */
export function showTraitDiceUi(
  settings: Pick<WorldSettings, "mechanicsMode" | "rngFrequency">,
): boolean {
  return settings.mechanicsMode === "full_rpg" && settings.rngFrequency !== "off";
}
