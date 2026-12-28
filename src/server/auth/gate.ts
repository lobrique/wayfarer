import "server-only";

/**
 * Everything not listed here needs a session, including routes that do not exist
 * yet. The manifest and icons are public because browsers fetch them without cookies.
 */
const PUBLIC_PATHS = new Set([
  "/unlock",
  "/api/unlock",
  "/manifest.webmanifest",
  "/icon.svg",
  "/apple-icon.png",
  "/favicon.ico",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
]);

/** Compiled CSS, fonts and scripts. They hold no story data. */
const PUBLIC_PREFIX = "/_next/static/";

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname) || pathname.startsWith(PUBLIC_PREFIX);
}

export function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

/** Limits a post-unlock destination to a path on this site. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  try {
    const base = "http://wayfarer.invalid";
    const url = new URL(value, base);
    // "/.//host" parses to a pathname of "//host", which browsers treat as another site.
    if (url.origin !== base || url.pathname.startsWith("//")) return "/";
    if (isPublicPath(url.pathname) || isApiPath(url.pathname)) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}
