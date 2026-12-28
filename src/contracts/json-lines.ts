import type { z } from "zod";

export const JSON_LINES_CONTENT_TYPE = "application/x-ndjson; charset=utf-8";

/** Reads newline-delimited JSON. Blank lines keep a quiet connection open. Throws on an invalid line. */
export async function* readJsonLines<Schema extends z.ZodType>(
  body: ReadableStream<Uint8Array>,
  schema: Schema,
): AsyncGenerator<z.output<Schema>, void, undefined> {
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
        if (line.trim()) yield schema.parse(JSON.parse(line));
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
