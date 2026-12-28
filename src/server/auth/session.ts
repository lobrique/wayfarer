import "server-only";
import { createHmac } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import type { AuthConfig } from "./config";
import { isSessionUserId, type SessionUserId } from "./gate";

export const SESSION_COOKIE = "wayfarer_session";
const SESSION_SECONDS = 60 * 60 * 24 * 30;
const ALGORITHM = "HS256";
const SUBJECT = "player";

const digest = (key: string, value: string) => createHmac("sha256", key).update(value).digest();

export interface Session {
  userId: SessionUserId;
}

// Both passcodes are part of the key, so changing either one signs every device out.
const signingKey = (config: AuthConfig) =>
  digest(config.secret, `session:${config.passcode}\0${config.partnerPasscode ?? ""}`);

export function createSessionToken(
  config: AuthConfig,
  userId: SessionUserId = "primary",
): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(SUBJECT)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(signingKey(config));
}

/** The library this cookie opens, or null when the cookie is missing, old, or signed out. */
export async function readSession(
  config: AuthConfig | null,
  token: string | undefined,
): Promise<Session | null> {
  if (!config || !token) return null;
  try {
    const { payload } = await jwtVerify(token, signingKey(config), {
      algorithms: [ALGORITHM],
      subject: SUBJECT,
      requiredClaims: ["exp"],
    });
    if (!isSessionUserId(payload.userId)) return null;
    if (payload.userId === "partner" && config.partnerPasscode === null) return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export async function isValidSession(
  config: AuthConfig | null,
  token: string | undefined,
): Promise<boolean> {
  return (await readSession(config, token)) !== null;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_SECONDS,
} as const;
