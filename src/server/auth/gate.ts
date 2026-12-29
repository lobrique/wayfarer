import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AuthConfig } from "./config";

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

export const SESSION_USER_IDS = ["primary", "partner"] as const;
export type SessionUserId = (typeof SESSION_USER_IDS)[number];

export function isSessionUserId(value: unknown): value is SessionUserId {
  return value === "primary" || value === "partner";
}

export function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname) || pathname.startsWith(PUBLIC_PREFIX)) return true;
  // Local dev mockup only: static HTML in public/ with no story data; never bypass auth in production.
  if (
    process.env.NODE_ENV === "development" &&
    pathname === "/typography-preview.html"
  ) {
    return true;
  }
  return false;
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

const digest = (key: string, value: string) => createHmac("sha256", key).update(value).digest();

const hashesMatch = (secret: string, left: string, right: string) =>
  timingSafeEqual(digest(secret, left), digest(secret, right));

/**
 * Which library a guess opens. Both passcodes are hashed before the result is
 * used, so the comparison takes the same time whether or not the partner
 * passcode is set and whether or not the guess is right. Primary wins if both
 * passcodes were set to the same text.
 */
export function matchPasscode(config: AuthConfig, guess: string): SessionUserId | null {
  const trimmed = guess.trim();
  const primary = hashesMatch(config.secret, trimmed, config.passcode);
  const partner = hashesMatch(config.secret, trimmed, config.partnerPasscode ?? config.passcode);
  if (primary) return "primary";
  if (config.partnerPasscode !== null && partner) return "partner";
  return null;
}
