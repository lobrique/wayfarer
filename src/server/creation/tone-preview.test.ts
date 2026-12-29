import { describe, expect, it } from "vitest";
import { generatedTonePreviewSchema } from "@/contracts";
import { createFakeModelProvider } from "@/server/model/fake";
import { generateTonePreview } from "./generate-tone-preview";

describe("generateTonePreview", () => {
  it("returns a short sample without using the world's usage tier", async () => {
    const provider = createFakeModelProvider();
    const preview = await generateTonePreview(
      { preset: "modern_slice_of_life", tone: "Cozy & Relaxed" },
      provider,
    );
    expect(generatedTonePreviewSchema.parse(preview).sample.length).toBeGreaterThan(20);
    expect(provider.calls[0]?.routing.usageStop).toBe("saver");
    expect(provider.calls[0]?.task).toBe("tone_preview");
  });
});
