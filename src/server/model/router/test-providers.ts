/**
 * The HTTP responses each provider documents, for tests. No test here has talked
 * to a real provider: these follow their published API references.
 */

export interface FakeProvider {
  modelId: string;
  keyVariable: string;
  host: string;
  keyHeader: string;
  /** Where the request puts the JSON Schema for structured output. */
  schemaIn: (body: never) => unknown;
  reply: (text: string) => object;
  refusal: object;
  /** Server-sent events up to, but not including, the end of the message. */
  streamText: (chunks: string[]) => object[];
  streamEnd: object[];
  /** Failures reported after the response has begun. */
  streamRateLimit: object;
  streamOverload: object;
}

const xaiMessage = (text: string) => ({
  type: "message",
  id: "msg_1",
  role: "assistant",
  status: "completed",
  content: [{ type: "output_text", text }],
});
const xaiResponse = (output: object[], status = "completed") => ({
  id: "resp_1",
  object: "response",
  created_at: 0,
  model: "grok-4.7",
  output,
  status,
  usage: { input_tokens: 12, output_tokens: 7, total_tokens: 19 },
});

const groqChunk = (delta: object, finish_reason: string | null = null) => ({
  id: "chatcmpl-1",
  object: "chat.completion.chunk",
  created: 0,
  model: "openai/gpt-oss-120b",
  choices: [{ index: 0, delta, finish_reason }],
});

const googleCandidate = (text: string, finishReason?: string) => ({
  candidates: [{ index: 0, content: { role: "model", parts: [{ text }] }, finishReason }],
  usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 7, totalTokenCount: 19 },
});

const anthropicMessage = (content: object[], stop_reason: string | null) => ({
  id: "msg_1",
  type: "message",
  role: "assistant",
  model: "claude-sonnet-5-6",
  content,
  stop_reason,
  stop_sequence: null,
  usage: { input_tokens: 12, output_tokens: 7 },
});

export const FAKE_PROVIDERS = {
  anthropic: {
    modelId: "anthropic/claude-sonnet-5-6",
    keyVariable: "ANTHROPIC_API_KEY",
    host: "api.anthropic.com",
    keyHeader: "x-api-key",
    schemaIn: (body: { output_config: { format: { schema: unknown } } }) =>
      body.output_config.format.schema,
    reply: (text) => anthropicMessage([{ type: "text", text }], "end_turn"),
    refusal: anthropicMessage([], "refusal"),
    streamText: (chunks) => [
      { type: "message_start", message: anthropicMessage([], null) },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      ...chunks.map((text) => ({
        type: "content_block_delta",
        index: 0,
        delta: { type: "text_delta", text },
      })),
    ],
    streamEnd: [
      { type: "content_block_stop", index: 0 },
      {
        type: "message_delta",
        delta: { stop_reason: "end_turn", stop_sequence: null },
        usage: { output_tokens: 7 },
      },
      { type: "message_stop" },
    ],
    streamRateLimit: { type: "error", error: { type: "rate_limit_error", message: "Slow down" } },
    streamOverload: { type: "error", error: { type: "overloaded_error", message: "Too busy" } },
  },
  google: {
    modelId: "google/gemini-helium",
    keyVariable: "GEMINI_API_KEY",
    host: "generativelanguage.googleapis.com",
    keyHeader: "x-goog-api-key",
    schemaIn: (body: { generationConfig: { responseJsonSchema: unknown } }) =>
      body.generationConfig.responseJsonSchema,
    reply: (text) => googleCandidate(text, "STOP"),
    refusal: { candidates: [{ index: 0, finishReason: "SAFETY" }] },
    streamText: (chunks) => chunks.map((text) => googleCandidate(text)),
    streamEnd: [googleCandidate("", "STOP")],
    streamRateLimit: {
      error: { code: 429, message: "Slow down", status: "RESOURCE_EXHAUSTED" },
    },
    streamOverload: { error: { code: 503, message: "Too busy", status: "UNAVAILABLE" } },
  },
  groq: {
    modelId: "groq/openai/gpt-oss-120b",
    keyVariable: "GROQ_API_KEY",
    host: "api.groq.com",
    keyHeader: "authorization",
    schemaIn: (body: { response_format: { json_schema: { schema: unknown } } }) =>
      body.response_format.json_schema.schema,
    reply: (text) => ({
      id: "chatcmpl-1",
      object: "chat.completion",
      created: 0,
      model: "openai/gpt-oss-120b",
      choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }],
      usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 },
    }),
    refusal: {
      id: "chatcmpl-1",
      object: "chat.completion",
      created: 0,
      model: "openai/gpt-oss-120b",
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: "" },
          finish_reason: "content_filter",
        },
      ],
      usage: { prompt_tokens: 12, completion_tokens: 0, total_tokens: 12 },
    },
    streamText: (chunks) => chunks.map((content) => groqChunk({ role: "assistant", content })),
    streamEnd: [
      {
        ...groqChunk({}, "stop"),
        x_groq: { usage: { prompt_tokens: 12, completion_tokens: 7, total_tokens: 19 } },
      },
    ],
    streamRateLimit: { error: { type: "rate_limit_error", message: "Slow down" } },
    streamOverload: { error: { type: "service_unavailable", message: "Too busy" } },
  },
  xai: {
    modelId: "xai/grok-4.7",
    keyVariable: "XAI_API_KEY",
    host: "api.grok.com",
    keyHeader: "authorization",
    schemaIn: (body: { text: { format: { schema: unknown } } }) => body.text.format.schema,
    reply: (text) => xaiResponse([xaiMessage(text)]),
    refusal: {
      ...xaiResponse([], "incomplete"),
      incomplete_details: { reason: "content_filter" },
    },
    streamText: (chunks) => [
      { type: "response.created", response: xaiResponse([], "in_progress") },
      { type: "response.output_item.added", output_index: 0, item: xaiMessage("") },
      ...chunks.map((delta) => ({
        type: "response.output_text.delta",
        item_id: "msg_1",
        output_index: 0,
        content_index: 0,
        delta,
      })),
    ],
    streamEnd: [{ type: "response.completed", response: xaiResponse([]) }],
    streamRateLimit: { type: "error", code: "rate_limit_exceeded", message: "Slow down" },
    streamOverload: { type: "error", code: "service_unavailable", message: "Too busy" },
  },
} satisfies Record<string, FakeProvider>;

export type FakeProviderName = keyof typeof FAKE_PROVIDERS;

export const json = (body: object, status = 200) => Response.json(body, { status });

export const rateLimited = () =>
  json({ error: { type: "rate_limit_error", message: "Slow down", code: 429 } }, 429);

export const overloaded = (status = 503) =>
  json({ error: { type: "overloaded_error", message: "Too busy", code: status } }, status);

/** Google's 429, as its `google.rpc` error details describe it. */
export const googleRateLimited = (retryDelay: string, quota: "PerMinute" | "PerDay") =>
  json(
    {
      error: {
        code: 429,
        message: "You exceeded your current quota.",
        status: "RESOURCE_EXHAUSTED",
        details: [
          {
            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
            violations: [{ quotaId: `GenerateRequests${quota}PerProjectPerModel-FreeTier` }],
          },
          { "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay },
        ],
      },
    },
    429,
  );

/** Set `hangs` to leave the response open, as a slow model would. */
export function sse(events: object[], { hangs = false } = {}): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const event of events) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }
      if (!hangs) controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream" } });
}

export interface SentRequest {
  url: URL;
  headers: Headers;
  body: Record<string, unknown>;
  signal: AbortSignal | null | undefined;
}

/** Answers each request with the next reply, and fails on one too many. */
export function fakeNetwork(...replies: (Response | (() => Response | Promise<Response>))[]) {
  const sent: SentRequest[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const reply = replies[sent.length];
    sent.push({
      url: new URL(String(input)),
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      signal: init?.signal,
    });
    init?.signal?.throwIfAborted();
    if (!reply) throw new Error("Unexpected request");
    return typeof reply === "function" ? reply() : reply;
  };
  return { fetch, sent };
}
