/** Dev builds and explicit env show play footer “Turn options” on mobile portrait. */
export function turnOptionsEnvEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.WAYFARER_TURN_OPTIONS === "true";
}

/** Dev flag to show the redundant scene cast strip on mobile portrait (Codex People stays canonical). */
export function sceneCastBarPortraitEnvEnabled(): boolean {
  return process.env.WAYFARER_SCENE_CAST_BAR === "true";
}
