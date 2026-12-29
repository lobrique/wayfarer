/**
 * Trust-based border treatment for People cards. Identity NPC tints stay on the name only.
 * Shown on mobile portrait only; neutral scores keep the default card chrome.
 */
export function npcAffinityBandClass(relationshipScore: number): string | undefined {
  if (relationshipScore >= 2) {
    return "portrait-play:border-accent/45 portrait-play:bg-accent/[0.06]";
  }
  if (relationshipScore <= -2) {
    return "portrait-play:border-danger/45 portrait-play:bg-danger/[0.06]";
  }
  return undefined;
}
