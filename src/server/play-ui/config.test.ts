import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sceneCastBarPortraitEnvEnabled, turnOptionsEnvEnabled } from "./config";

describe("turnOptionsEnvEnabled", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is on in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(turnOptionsEnvEnabled()).toBe(true);
  });

  it("is off in production unless WAYFARER_TURN_OPTIONS is true", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(turnOptionsEnvEnabled()).toBe(false);
    vi.stubEnv("WAYFARER_TURN_OPTIONS", "true");
    expect(turnOptionsEnvEnabled()).toBe(true);
  });
});

describe("sceneCastBarPortraitEnvEnabled", () => {
  it("follows WAYFARER_SCENE_CAST_BAR only", () => {
    vi.unstubAllEnvs();
    expect(sceneCastBarPortraitEnvEnabled()).toBe(false);
    vi.stubEnv("WAYFARER_SCENE_CAST_BAR", "true");
    expect(sceneCastBarPortraitEnvEnabled()).toBe(true);
  });
});
