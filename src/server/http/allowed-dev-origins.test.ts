import { describe, expect, it } from "vitest";
import { allowedDevOriginsFromEnv, normalizeAllowedDevOrigin } from "./allowed-dev-origins";

describe("normalizeAllowedDevOrigin", () => {
  it("keeps bare IPs and wildcards", () => {
    expect(normalizeAllowedDevOrigin("192.168.1.241")).toBe("192.168.1.241");
    expect(normalizeAllowedDevOrigin("192.168.1.*")).toBe("192.168.1.*");
  });

  it("strips scheme and port from common mis-entries", () => {
    expect(normalizeAllowedDevOrigin("http://192.168.1.241:3001")).toBe("192.168.1.241");
    expect(normalizeAllowedDevOrigin("192.168.1.241:3001")).toBe("192.168.1.241");
  });
});

describe("allowedDevOriginsFromEnv", () => {
  it("parses comma-separated hostnames", () => {
    expect(allowedDevOriginsFromEnv("192.168.1.241, 192.168.1.*")).toEqual([
      "192.168.1.241",
      "192.168.1.*",
    ]);
  });
});
