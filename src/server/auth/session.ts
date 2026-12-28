import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import type { AuthConfig } from "./config";

export const SESSION_COOKIE = "wayfarer_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;
const ALGORITHM = "HS256";
const SUBJECT = "player";

const digest = (key: string, value: string) => createHmac("sha256", key).update(value).digest();

// The passcode is part of the key, so changing it signs out every device.
const signingKey = ({ passcode, secret }: AuthConfig) => digest(secret, `session:${passcode}`);

export function passcodeMatches(config: AuthConfig, guess: string): boolean {
  return timingSafeEqual(
    digest(config.secret, guess.trim()),
    digest(config.secret, config.passcode),
  );
}

export function createSessionToken(config: AuthConfig): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(SUBJECT)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(signingKey(config));
}

export async function isValidSession(
  config: AuthConfig | null,
  token: string | undefined,
): Promise<boolean> {
  if (!config || !token) return false;
  try {
    await jwtVerify(token, signingKey(config), {
      algorithms: [ALGORITHM],
      subject: SUBJECT,
      requiredClaims: ["exp"],
    });
    return true;
  } catch {
    return false;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_SECONDS,
} as const;
