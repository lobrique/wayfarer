import { SignJWT } from "jose";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DbConnection } from "@/db/client";
import { unlockAttempts } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { readAuthConfig } from "./config";
import { isPublicPath, matchPasscode, safeReturnPath } from "./gate";
import { createSessionToken, isValidSession, readSession } from "./session";
import { allowUnlockAttempt, clearUnlockAttempts } from "./throttle";

const config = {
  passcode: "primary-fake-pass",
  partnerPasscode: null,
  secret: crypto.randomUUID().repeat(2),
};
const partnered = { ...config, partnerPasscode: "partner-fake-pass" };

describe("readAuthConfig", () => {
  const env = (passcode?: string, secret?: string, partner?: string) =>
    ({
      WAYFARER_PASSCODE: passcode,
      SESSION_SECRET: secret,
      WAYFARER_PARTNER_PASSCODE: partner,
    }) as unknown as NodeJS.ProcessEnv;

  it("returns null unless both settings are present and long enough", () => {
    expect(readAuthConfig(env(config.passcode, config.secret))).toEqual(config);
    expect(readAuthConfig(env(undefined, config.secret))).toBeNull();
    expect(readAuthConfig(env(config.passcode, undefined))).toBeNull();
    expect(readAuthConfig(env("", ""))).toBeNull();
    expect(readAuthConfig(env("        ", config.secret))).toBeNull();
    expect(readAuthConfig(env("short", config.secret))).toBeNull();
    expect(readAuthConfig(env(config.passcode, "short"))).toBeNull();
  });

  it("treats a blank partner passcode as unset and a short one as misconfigured", () => {
    expect(readAuthConfig(env(config.passcode, config.secret, "   "))).toEqual(config);
    expect(readAuthConfig(env(config.passcode, config.secret, "short"))).toBeNull();
    expect(readAuthConfig(env(config.passcode, config.secret, "  partner-fake-pass  "))).toEqual(
      partnered,
    );
  });
});

describe("sessions", () => {
  afterEach(() => vi.useRealTimers());

  it("accepts its own token and remembers which library it opened", async () => {
    const primary = await createSessionToken(partnered, "primary");
    const partner = await createSessionToken(partnered, "partner");
    expect(await readSession(partnered, primary)).toEqual({ userId: "primary" });
    expect(await readSession(partnered, partner)).toEqual({ userId: "partner" });
    expect(await isValidSession(config, await createSessionToken(config))).toBe(true);
  });

  it("rejects a missing, malformed or altered token, and any token without config", async () => {
    const token = await createSessionToken(config);
    expect(await isValidSession(config, undefined)).toBe(false);
    expect(await isValidSession(config, "nonsense")).toBe(false);
    expect(await isValidSession(config, `${token.slice(0, -4)}AAAA`)).toBe(false);
    expect(await isValidSession(null, token)).toBe(false);
  });

  it("rejects old tokens once either passcode or the secret changes", async () => {
    const primary = await createSessionToken(partnered, "primary");
    const partner = await createSessionToken(partnered, "partner");
    expect(await isValidSession({ ...partnered, passcode: "other-primary-pass" }, primary)).toBe(
      false,
    );
    expect(
      await isValidSession({ ...partnered, partnerPasscode: "other-partner-pass" }, primary),
    ).toBe(false);
    expect(
      await isValidSession({ ...partnered, partnerPasscode: "other-partner-pass" }, partner),
    ).toBe(false);
    expect(await isValidSession({ ...partnered, secret: "x".repeat(40) }, partner)).toBe(false);
    expect(await readSession({ ...config, partnerPasscode: null }, partner)).toBeNull();
  });

  it("rejects a token signed with the raw secret", async () => {
    const forged = await new SignJWT()
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("player")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(config.secret));
    expect(await isValidSession(config, forged)).toBe(false);
  });

  it("expires after 30 days", async () => {
    const token = await createSessionToken(config);
    vi.useFakeTimers({ now: Date.now() + 31 * 24 * 60 * 60 * 1000 });
    expect(await isValidSession(config, token)).toBe(false);
  });

  it("opens the primary library or the partner library", () => {
    expect(matchPasscode(partnered, partnered.passcode)).toBe("primary");
    expect(matchPasscode(partnered, `  ${partnered.partnerPasscode}  `)).toBe("partner");
    expect(matchPasscode(partnered, "not-a-passcode")).toBeNull();
    expect(matchPasscode(partnered, "")).toBeNull();
    expect(matchPasscode(config, "partner-fake-pass")).toBeNull();
    const same = { ...config, partnerPasscode: config.passcode };
    expect(matchPasscode(same, config.passcode)).toBe("primary");
  });
});

describe("gate paths", () => {
  it("covers everything except the short allowlist", () => {
    for (const path of ["/unlock", "/api/unlock", "/manifest.webmanifest", "/_next/static/a.js"]) {
      expect(isPublicPath(path)).toBe(true);
    }
    for (const path of [
      "/",
      "/unlock/x",
      "/unlockx",
      "/api/unlock/x",
      "/icons",
      "/_next/image",
      "/typography-preview.html",
    ]) {
      expect(isPublicPath(path)).toBe(false);
    }
  });

  it("allows the typography mockup in development only", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isPublicPath("/typography-preview.html")).toBe(true);
  });

  it("only returns to pages on this site", () => {
    expect(safeReturnPath("/worlds/abc?from=1")).toBe("/worlds/abc?from=1");
    for (const path of [
      "https://example.com",
      "//example.com",
      "/\\example.com",
      "/.//example.com",
      "/\t/example.com",
      "/api/worlds",
      "/unlock",
      "worlds",
      undefined,
      ["/worlds"],
    ]) {
      expect(safeReturnPath(path)).toBe("/");
    }
  });
});

describe("unlock throttle", () => {
  let connection: DbConnection;
  const now = new Date("2026-01-10T12:00:00Z");
  const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
  const attempt = (address: string, when = now) =>
    allowUnlockAttempt(connection.db, config.secret, address, when);

  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => connection.db.delete(unlockAttempts));

  it("allows five guesses per client, even in parallel, then waits 15 minutes", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () => attempt("1.1.1.1")));
    expect(results.filter(Boolean)).toHaveLength(5);
    expect(await attempt("2.2.2.2")).toBe(true);
    expect(await attempt("1.1.1.1", later(14))).toBe(false);
    expect(await attempt("1.1.1.1", later(15))).toBe(true);
  });

  it("caps guesses from many clients, without letting one client use up the cap", async () => {
    for (let i = 0; i < 150; i++) await attempt("1.1.1.1");
    expect(await attempt("2.2.2.2")).toBe(true);
    for (let i = 0; i < 94; i++) expect(await attempt(`client-${i}`)).toBe(true);
    expect(await attempt("one-more")).toBe(false);
    expect(await attempt("one-more", later(61))).toBe(true);
  });

  it("starts over after a correct passcode and stores no addresses", async () => {
    for (let i = 0; i < 5; i++) await attempt("1.1.1.1");
    expect(JSON.stringify(await connection.db.select().from(unlockAttempts))).not.toContain(
      "1.1.1.1",
    );
    await clearUnlockAttempts(connection.db, config.secret, "1.1.1.1", now);
    expect(await attempt("1.1.1.1")).toBe(true);
  });
});
