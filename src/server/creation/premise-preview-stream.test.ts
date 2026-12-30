import { describe, expect, it } from "vitest";
import { premisePreviewStreamEventSchema, readJsonLines } from "@/contracts";
import { testCreateWorldRequest } from "@/test/create-world-request";
import { createFakeModelProvider } from "@/server/model/fake";
import { generatePremisePreviewTriple } from "./generate-premise-preview";
import { streamPremisePreviewTriple } from "./stream-premise-preview";

describe("premise preview stream", () => {
  const context = () => {
    const request = testCreateWorldRequest();
    return {
      preset: request.preset,
      settings: request.settings,
      seed: 11,
      variant: "triple" as const,
      character: {
        name: request.character.name,
        bio: request.character.bio,
        goal: request.character.goal ?? "",
        fear: request.character.fear ?? "",
      },
    };
  };

  it("drafts three options progressively", async () => {
    const provider = createFakeModelProvider();
    const progress: string[] = [];
    const preview = await generatePremisePreviewTriple(context(), provider, undefined, (event) => {
      progress.push(`${event.phase}:${event.option_index}`);
    });
    expect(preview.options).toHaveLength(3);
    expect(progress).toContain("drafting:0");
    expect(progress).toContain("option:2");
    expect(provider.calls.filter((call) => call.task === "premise_preview")).toHaveLength(3);
  });

  it("emits NDJSON through done", async () => {
    const events: unknown[] = [];
    for await (const event of readJsonLines(
      streamPremisePreviewTriple(context(), createFakeModelProvider()),
      premisePreviewStreamEventSchema,
    )) {
      events.push(event);
    }
    expect(events.some((event) => (event as { phase: string }).phase === "drafting")).toBe(true);
    expect(events.at(-1)).toMatchObject({ phase: "done" });
  });
});
