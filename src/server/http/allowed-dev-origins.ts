/** Hostname entry for Next.js `allowedDevOrigins` (scheme and port stripped). */
export function normalizeAllowedDevOrigin(entry: string): string {
  let host = entry.trim();
  if (!host) return host;
  if (host.includes("://")) {
    try {
      host = new URL(host).hostname;
    } catch {
      return host.toLowerCase();
    }
  }
  if (host.startsWith("[") && host.includes("]")) {
    host = host.slice(1, host.indexOf("]"));
  } else {
    const colon = host.lastIndexOf(":");
    if (colon > -1 && /^\d+$/.test(host.slice(colon + 1))) {
      host = host.slice(0, colon);
    }
  }
  return host.toLowerCase();
}

export function allowedDevOriginsFromEnv(
  raw = process.env.ALLOWED_DEV_ORIGINS,
): string[] | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const origins = trimmed
    .split(",")
    .map((entry) => normalizeAllowedDevOrigin(entry))
    .filter(Boolean);
  return origins.length > 0 ? origins : undefined;
}
