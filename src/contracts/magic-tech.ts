/** 0 = mundane only; 100 = wonder or advanced tech shapes daily life. */
export const MAGIC_TECH_MIN = 0;
export const MAGIC_TECH_MAX = 100;
export const DEFAULT_MAGIC_TECH_LEVEL = 50;

export function clampMagicTechLevel(level: number): number {
  return Math.min(MAGIC_TECH_MAX, Math.max(MAGIC_TECH_MIN, Math.round(level)));
}

export function magicTechShortLabel(level: number): string {
  const clamped = clampMagicTechLevel(level);
  if (clamped <= 20) return "Mundane";
  if (clamped <= 40) return "Whispers of wonder";
  if (clamped <= 60) return "Balanced blend";
  if (clamped <= 80) return "Magic or tech common";
  return "Wonder everywhere";
}

/** Prompt copy for world generation and the Game Master. */
export function describeMagicTechLevel(level: number): string {
  const clamped = clampMagicTechLevel(level);
  const label = magicTechShortLabel(clamped);
  if (clamped <= 20) {
    return `${label} (${clamped}/100). Everyday life runs on ordinary tools and human skill; supernatural or futuristic elements are rare, subtle, and costly when they appear.`;
  }
  if (clamped <= 40) {
    return `${label} (${clamped}/100). Hints of magic, the uncanny, or clever technology surface at the margins without dominating society.`;
  }
  if (clamped <= 60) {
    return `${label} (${clamped}/100). Magic, advanced science, or both sit alongside the mundane in rough equilibrium.`;
  }
  if (clamped <= 80) {
    return `${label} (${clamped}/100). Schools, markets, and power structures assume access to significant magic or technology.`;
  }
  return `${label} (${clamped}/100). Reality bends toward spectacle—spells, marvels, or bleeding-edge tech are part of daily negotiations.`;
}
