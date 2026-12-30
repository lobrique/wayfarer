import "server-only";

/** Server-wide dev gate; per-world `illustrations_enabled` also turns the pipeline on. */
export function illustrationsEnvEnabled(): boolean {
  return process.env.WAYFARER_ILLUSTRATIONS_ENABLED === "true";
}

export function illustrationsPipelineEnabled(world: { illustrationsEnabled: boolean }): boolean {
  return world.illustrationsEnabled || illustrationsEnvEnabled();
}
