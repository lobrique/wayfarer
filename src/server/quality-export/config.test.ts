import { afterEach, describe, expect, it, vi } from "vitest";
import { qualityExportEnvEnabled } from "./config";

afterEach(() => vi.unstubAllEnvs());

describe("qualityExportEnvEnabled", () => {
  it("is on in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(qualityExportEnvEnabled()).toBe(true);
  });

  it("is off in production unless flagged", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(qualityExportEnvEnabled()).toBe(false);
    vi.stubEnv("WAYFARER_QUALITY_EXPORT", "true");
    expect(qualityExportEnvEnabled()).toBe(true);
  });
});
