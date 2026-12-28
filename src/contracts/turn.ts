import { z } from "zod";
import { apiErrorSchema } from "./errors";
import { rollResultSchema, sceneSchema } from "./scene";
import { modelUsageTierSchema } from "./settings";
import { worldSummarySchema } from "./world";

export const turnActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("choice"), choiceId: z.string().min(1).max(20) }),
  z.object({ kind: z.literal("freeform"), text: z.string().trim().min(1).max(1000) }),
]);
export type TurnAction = z.infer<typeof turnActionSchema>;

export const turnRequestSchema = z.object({
  /** Made once per player action and reused on retry, so a retry never adds a second turn. */
  requestId: z.uuid(),
  /** The turn this action creates: turnCount + 1. A stale value gets `stale_turn`. */
  turnNumber: z.number().int().positive(),
  action: turnActionSchema,
  /** The quick-control slider: applies to this turn only. Omit to use the saved setting. */
  modelUsageTier: modelUsageTierSchema.optional(),
  /** "Deep Scene": use the dialogue model for this one turn. */
  deepScene: z.boolean(),
});
export type TurnRequest = z.infer<typeof turnRequestSchema>;

/**
 * The turn endpoint answers with newline-delimited JSON, one event per line:
 *
 *   turn_started, roll?, (narration_delta | narration_reset)*, turn_completed | turn_failed
 *
 * Nothing is saved until `turn_completed`. Errors found before streaming starts
 * use a normal HTTP error status with an `apiErrorResponseSchema` body.
 */
export const turnEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("turn_started"),
    requestId: z.uuid(),
    turnNumber: z.number().int().positive(),
  }),
  z.object({ type: z.literal("roll"), roll: rollResultSchema }),
  z.object({ type: z.literal("narration_delta"), text: z.string() }),
  /** Discard the narration so far: a backup model is starting over. */
  z.object({ type: z.literal("narration_reset") }),
  /** `scene` is authoritative and replaces the streamed text. */
  z.object({ type: z.literal("turn_completed"), scene: sceneSchema, world: worldSummarySchema }),
  z.object({ type: z.literal("turn_failed"), error: apiErrorSchema }),
]);
export type TurnEvent = z.infer<typeof turnEventSchema>;

export const TURN_STREAM_CONTENT_TYPE = "application/x-ndjson; charset=utf-8";

export function encodeTurnEvent(event: TurnEvent): string {
  return `${JSON.stringify(event)}\n`;
}

/** Reads a turn response body. Throws if a line is not a valid turn event. */
export async function* readTurnEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<TurnEvent, void, undefined> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = done ? "" : (lines.pop() ?? "");
      for (const line of lines) {
        if (line.trim()) yield turnEventSchema.parse(JSON.parse(line));
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export const undoRequestSchema = z.object({
  /** The turn to remove. A second tap finds it gone and gets `stale_turn`. */
  turnNumber: z.number().int().positive(),
});
export type UndoRequest = z.infer<typeof undoRequestSchema>;

export const undoResponseSchema = z.object({
  world: worldSummarySchema,
  /** The scene that is now the latest. */
  scene: sceneSchema,
});
export type UndoResponse = z.infer<typeof undoResponseSchema>;
