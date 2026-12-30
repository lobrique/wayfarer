export type IllustrationStorageMode = "local" | "vercel_blob";

export function illustrationStorageMode(
  env: NodeJS.ProcessEnv = process.env,
): IllustrationStorageMode {
  if (env.BLOB_READ_WRITE_TOKEN?.trim()) return "vercel_blob";
  return "local";
}

/** Public base URL for locally stored assets (must reach `GET /api/illustrations/assets/...`). */
export function illustrationPublicBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.WAYFARER_ILLUSTRATION_PUBLIC_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://127.0.0.1:3000";
}

export function illustrationLocalDir(env: NodeJS.ProcessEnv = process.env): string {
  return env.WAYFARER_ILLUSTRATION_LOCAL_DIR?.trim() || ".data/illustrations";
}
