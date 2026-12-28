import { describe, expect, it } from "vitest";
import { z } from "zod";
import * as clientContracts from ".";
import * as serverContracts from "./server";
import { encodeTurnEvent, readTurnEvents, type TurnEvent } from "./turn";

function schemasIn(module: Record<string, unknown>): [string, z.ZodType][] {
  return Object.entries(module).filter(
    (entry): entry is [string, z.ZodType] => entry[1] instanceof z.ZodType,
  );
}

describe("client contracts", () => {
  it.each(schemasIn(clientContracts))("%s has no field for server-only data", (_name, schema) => {
    const json = JSON.stringify(z.toJSONSchema(schema));
    expect(json).not.toMatch(/bible|hidden|secret|stateBefore|stateDiff|clues|antagonist/i);
  });

  it("does not export a server contract", () => {
    const clientNames = Object.keys(clientContracts);
    expect(Object.keys(serverContracts).filter((name) => clientNames.includes(name))).toEqual([]);
  });

  it("rejects a roll whose total does not add up", () => {
    const roll = {
      attempt: "Pick the lock",
      d20: 14,
      modifiers: [{ source: "trait", label: "Observant", value: 2 }],
      total: 16,
      dc: 16,
      tier: "clean_success",
    };
    expect(clientContracts.rollResultSchema.safeParse(roll).success).toBe(true);
    expect(clientContracts.rollResultSchema.safeParse({ ...roll, total: 17 }).success).toBe(false);
  });

  it("leaves omitted settings out of a partial update", () => {
    expect(clientContracts.updateSettingsRequestSchema.parse({ rngFrequency: "off" })).toEqual({
      rngFrequency: "off",
    });
  });
});

describe("server contracts", () => {
  it.each(["generatedWorldSchema", "actionCheckSchema", "sceneOutcomeSchema"] as const)(
    "%s converts to JSON Schema for structured output",
    (name) => {
      expect(z.toJSONSchema(serverContracts[name])).toMatchObject({ type: "object" });
    },
  );
});

describe("turn stream", () => {
  const events: TurnEvent[] = [
    { type: "turn_started", requestId: "6f1b0f0e-9c57-4c1c-8f5e-0a4f6f0f7b11", turnNumber: 3 },
    { type: "narration_delta", text: "You wait.\n\n“Déjà vu,” she says." },
    { type: "narration_reset" },
  ];

  function streamOf(bytes: Uint8Array, chunkSize: number) {
    return new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < bytes.length; i += chunkSize) {
          controller.enqueue(bytes.slice(i, i + chunkSize));
        }
        controller.close();
      },
    });
  }

  it.each([1, 7, 10_000])("survives being split into %i-byte chunks", async (chunkSize) => {
    const bytes = new TextEncoder().encode(events.map(encodeTurnEvent).join(""));
    const received = await Array.fromAsync(readTurnEvents(streamOf(bytes, chunkSize)));
    expect(received).toEqual(events);
  });

  it("throws on an unknown event", async () => {
    const bytes = new TextEncoder().encode('{"type":"surprise"}\n');
    await expect(Array.fromAsync(readTurnEvents(streamOf(bytes, 100)))).rejects.toThrow();
  });
});
