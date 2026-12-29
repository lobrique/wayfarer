import { describe, expect, it, vi } from "vitest";
import { isUuid, randomRequestId } from "./random-request-id";

describe("randomRequestId", () => {
  it("returns a UUID string from randomUUID when available", () => {
    const spy = vi
      .spyOn(crypto, "randomUUID")
      .mockReturnValue("6f1b0f0e-9c57-4c1c-8f5e-0a4f6f0f7b11");
    expect(randomRequestId()).toBe("6f1b0f0e-9c57-4c1c-8f5e-0a4f6f0f7b11");
    expect(isUuid(randomRequestId())).toBe(true);
    spy.mockRestore();
  });

  it("falls back to a v4 UUID when randomUUID is unavailable (LAN HTTP dev)", () => {
    const native = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", {
      configurable: true,
      value: undefined,
    });
    try {
      const id = randomRequestId();
      expect(isUuid(id)).toBe(true);
      expect(id[14]).toBe("4");
      expect("89ab".includes(id[19]!.toLowerCase())).toBe(true);
    } finally {
      Object.defineProperty(crypto, "randomUUID", {
        configurable: true,
        value: native,
      });
    }
  });
});
