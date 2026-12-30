import { describe, expect, it } from "vitest";
import { copyTextToClipboard } from "./copy-to-clipboard";

describe("copyTextToClipboard", () => {
  it("returns false for empty text without touching the clipboard", async () => {
    await expect(copyTextToClipboard("   ")).resolves.toBe(false);
  });
});
