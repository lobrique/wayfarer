import type { LoveInterestMode } from "@/contracts";

/** Portfolio-safe, neutral copy for the turn-zero opening card. */
export function openingRomanceCastHint(
  mode: LoveInterestMode,
  loveInterestCount: number,
): { label: string; detail: string } | null {
  if (mode === "single") return null;

  const countSuffix =
    loveInterestCount >= 2 ? ` (${loveInterestCount} recurring interests in your cast)` : "";

  if (mode === "triangle") {
    return {
      label: "Cast",
      detail: `Two romance threads are possible${countSuffix}.`,
    };
  }

  return {
    label: "Cast",
    detail: `Several romance threads are possible${countSuffix}.`,
  };
}
