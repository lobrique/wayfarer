import "server-only";

/** Dev builds and explicit prod flag show the Codex quality-export control. */
export function qualityExportEnvEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.WAYFARER_QUALITY_EXPORT === "true";
}
