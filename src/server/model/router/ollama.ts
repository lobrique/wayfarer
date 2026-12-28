import "server-only";
import { z } from "zod";
import {
  ModelError,
  type ModelErrorCode,
  type ModelMessage,
  type ModelObjectRequest,
  type ModelObjectResult,
  type ModelProvider,
  type ModelRequest,
  type ModelStreamEvent,
  type ModelTextResult,
  type ModelUsage,
} from "../provider";
import { chooseModelSlot, type ModelSlot } from "./slots";

/**
 * Local Ollama adapter. It speaks Ollama's HTTP API, so a turn can set
 * `keep_alive` and an unload can send `0`, with no extra SDK.
 *
 * One model name covers every slot unless a slot sets its own. Ollama then
 * keeps a single model resident, which is what fits an 18GB machine.
 *
 * Errors name the setting or the server. They leave out the prompt, the reply
 * and the response body, because any of those can carry the hidden plot.
 */

const DEFAULT_BASE_URL = "http://127.0.0.1:11434";
const DEFAULT_KEEP_ALIVE = "5m";

type Env = Readonly<Record<string, string | undefined>>;
/** A duration such as `5m`, or a number of seconds. `0` unloads the model. */
type KeepAlive = string | number;

export interface OllamaAdapterOptions {
  /** Replaces the network in tests. */
  fetch?: typeof globalThis.fetch;
  /** Defaults to `process.env` for `unloadOllamaModel`. */
  env?: Env;
}

interface OllamaSettings {
  baseUrl: string;
  /** Applied to generation requests. Unload always sends `0`. */
  keepAlive: KeepAlive;
  slots: Record<ModelSlot, string>;
}

interface OllamaChunk {
  message?: { content?: unknown };
  done?: boolean;
  prompt_eval_count?: unknown;
  eval_count?: unknown;
  error?: unknown;
}

const SLOT_VARIABLES: Record<ModelSlot, string> = {
  fast: "OLLAMA_MODEL_FAST",
  world: "OLLAMA_MODEL_WORLD",
  dialogue: "OLLAMA_MODEL_DIALOGUE",
};

const DURATION = /^-?(?:\d+(?:\.\d+)?(?:ns|us|µs|ms|s|m|h))+$/;

/** Throws `ModelError("misconfigured")` at once when a model or URL is unusable. */
export function createOllamaModelProvider(
  env: Env,
  { fetch: fetchImpl = globalThis.fetch }: OllamaAdapterOptions = {},
): ModelProvider {
  const settings = readSettings(env);

  return {
    generateText(request) {
      return completeText(settings, fetchImpl, request, modelFor(settings, request));
    },

    generateObject(request) {
      return completeObject(settings, fetchImpl, request);
    },

    streamText(request) {
      return streamChat(settings, fetchImpl, request, modelFor(settings, request));
    },
  };
}

/**
 * Asks Ollama to evict a model (`keep_alive: 0`).
 *
 * Does nothing when `MODEL_PROVIDER` is not `ollama`, so callers can run it on
 * every shutdown. With no `model`, every configured slot is unloaded once
 * (shared names are not loaded three times). Rejects with `ModelError` when
 * the server is offline or answers with an HTTP error. The raw network error
 * is not rethrown.
 */
export async function unloadOllamaModel(
  model?: string,
  { env = process.env, fetch: fetchImpl = globalThis.fetch }: OllamaAdapterOptions = {},
): Promise<void> {
  if (env.MODEL_PROVIDER?.trim() !== "ollama") return;

  const baseUrl = readBaseUrl(env);
  const names = model?.trim() ? [model.trim()] : [...new Set(Object.values(readSlots(env)))];
  for (const name of names) {
    await postUnload(fetchImpl, baseUrl, name);
  }
}

async function completeText(
  settings: OllamaSettings,
  fetchImpl: typeof fetch,
  request: ModelRequest,
  model: string,
): Promise<ModelTextResult> {
  const modelId = idFor(model);
  const chunk = await chat(settings, fetchImpl, {
    model,
    system: request.system,
    messages: request.messages,
    stream: false,
    maxOutputTokens: request.maxOutputTokens,
    signal: request.signal,
  });
  const text = messageText(chunk);
  if (typeof chunk.error === "string" || !text.trim()) {
    throw new ModelError("unavailable", `${modelId} returned no text`);
  }
  return { text, modelId, usage: usageOf(chunk) };
}

async function completeObject<Schema extends z.ZodType>(
  settings: OllamaSettings,
  fetchImpl: typeof fetch,
  request: ModelObjectRequest<Schema>,
): Promise<ModelObjectResult<z.output<Schema>>> {
  const model = modelFor(settings, request);
  const modelId = idFor(model);
  const format = outputSchema(request.schema);
  let correction: ModelMessage | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const chunk = await chat(settings, fetchImpl, {
      model,
      system: request.system,
      messages: correction ? [...request.messages, correction] : request.messages,
      stream: false,
      format,
      maxOutputTokens: request.maxOutputTokens,
      signal: request.signal,
    });
    const text = messageText(chunk);
    // An empty reply is a failed call, not a schema miss, so it does not use the retry.
    if (typeof chunk.error === "string" || !text.trim()) {
      throw new ModelError("unavailable", `${modelId} returned no text`);
    }
    try {
      return {
        object: parseStructured(request.schema, text),
        modelId,
        usage: usageOf(chunk),
      };
    } catch (error) {
      if (correction) {
        throw new ModelError(
          "invalid_output",
          `${modelId} returned output that does not fit the schema`,
        );
      }
      correction = { role: "user", content: describeMistake(error) };
    }
  }
  throw new ModelError("invalid_output", `${modelId} returned output that does not fit the schema`);
}

async function* streamChat(
  settings: OllamaSettings,
  fetchImpl: typeof fetch,
  request: ModelRequest,
  model: string,
): AsyncGenerator<ModelStreamEvent> {
  const modelId = idFor(model);
  // Stops Ollama generating when the reader leaves before `done`.
  const reader = new AbortController();
  const signal = request.signal ? AbortSignal.any([request.signal, reader.signal]) : reader.signal;
  let response: Response | undefined;
  try {
    response = await post(
      fetchImpl,
      `${settings.baseUrl}/api/chat`,
      chatBody(settings, {
        model,
        system: request.system,
        messages: request.messages,
        stream: true,
        maxOutputTokens: request.maxOutputTokens,
        signal,
      }),
      signal,
      settings.baseUrl,
      model,
    );
    let text = "";
    for await (const chunk of readNdjson(response, modelId)) {
      if (typeof chunk.error === "string") {
        throw new ModelError("unavailable", `${modelId} stopped before finishing`);
      }
      const delta = messageText(chunk);
      if (delta) {
        text += delta;
        yield { type: "delta", text: delta };
      }
      if (chunk.done) {
        if (!text.trim()) throw new ModelError("unavailable", `${modelId} returned no text`);
        yield { type: "done", text, modelId, usage: usageOf(chunk) };
        return;
      }
    }
    throw new ModelError("unavailable", `${modelId} stopped before finishing`);
  } catch (error) {
    throw asTransportError(error, settings.baseUrl, request.signal, modelId);
  } finally {
    reader.abort();
    await discard(response);
  }
}

interface ChatCall {
  model: string;
  system: string;
  messages: readonly ModelMessage[];
  stream: boolean;
  format?: Record<string, unknown>;
  maxOutputTokens?: number;
  signal?: AbortSignal;
  /** Overrides the turn default for this call. */
  keepAlive?: KeepAlive;
}

async function chat(
  settings: OllamaSettings,
  fetchImpl: typeof fetch,
  call: ChatCall,
): Promise<OllamaChunk> {
  const modelId = idFor(call.model);
  try {
    const response = await post(
      fetchImpl,
      `${settings.baseUrl}/api/chat`,
      chatBody(settings, call),
      call.signal,
      settings.baseUrl,
      call.model,
    );
    return await readEnvelope(response, modelId);
  } catch (error) {
    throw asTransportError(error, settings.baseUrl, call.signal, modelId);
  }
}

function chatBody(settings: OllamaSettings, call: ChatCall): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: call.model,
    messages: toMessages(call.system, call.messages),
    stream: call.stream,
    keep_alive: call.keepAlive ?? settings.keepAlive,
  };
  if (call.format) body.format = call.format;
  if (call.maxOutputTokens && call.maxOutputTokens > 0) {
    body.options = { num_predict: call.maxOutputTokens };
  }
  return body;
}

function toMessages(system: string, messages: readonly ModelMessage[]) {
  const chatMessages: { role: "system" | "user" | "assistant"; content: string }[] = [];
  if (system) chatMessages.push({ role: "system", content: system });
  for (const message of messages) chatMessages.push(message);
  return chatMessages;
}

async function postUnload(fetchImpl: typeof fetch, baseUrl: string, model: string): Promise<void> {
  // An empty generate with keep_alive 0 is Ollama's documented unload. No prompt.
  const response = await post(
    fetchImpl,
    `${baseUrl}/api/generate`,
    { model, keep_alive: 0 },
    undefined,
    baseUrl,
    model,
  );
  await discard(response);
}

async function post(
  fetchImpl: typeof fetch,
  url: string,
  body: unknown,
  signal: AbortSignal | undefined,
  baseUrl: string,
  model: string,
): Promise<Response> {
  if (signal?.aborted) throw new ModelError("aborted", "The request was aborted");
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    throw asTransportError(error, baseUrl, signal, idFor(model));
  }
  if (!response.ok) {
    const status = response.status;
    await discard(response);
    throw httpError(status, baseUrl, model);
  }
  return response;
}

async function readEnvelope(response: Response, modelId: string): Promise<OllamaChunk> {
  let raw = "";
  try {
    raw = await response.text();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ModelError("unavailable", `${modelId} stopped before finishing`);
  }
  return parseChunk(raw, modelId);
}

async function* readNdjson(response: Response, modelId: string): AsyncGenerator<OllamaChunk> {
  const body = response.body;
  if (!body) throw new ModelError("unavailable", `${modelId} stopped before finishing`);
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const taken = takeLines(buffer);
      buffer = taken.rest;
      for (const line of taken.lines) yield parseChunk(line, modelId);
    }
    buffer += decoder.decode();
    const tail = buffer.trim();
    if (tail) yield parseChunk(tail, modelId);
  } finally {
    reader.releaseLock();
  }
}

/** Parses one Ollama JSON object. The text is never copied into the error. */
function parseChunk(raw: string, modelId: string): OllamaChunk {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      throw new ModelError("unavailable", `${modelId} returned an unreadable response`);
    }
    return parsed as OllamaChunk;
  } catch (error) {
    if (error instanceof ModelError) throw error;
    throw new ModelError("unavailable", `${modelId} returned an unreadable response`);
  }
}

function takeLines(buffer: string): { lines: string[]; rest: string } {
  const lines: string[] = [];
  let start = 0;
  for (let index = 0; index < buffer.length; index++) {
    if (buffer[index] === "\n") {
      const line = buffer.slice(start, index).trim();
      if (line) lines.push(line);
      start = index + 1;
    }
  }
  return { lines, rest: buffer.slice(start) };
}

function messageText(chunk: OllamaChunk): string {
  const content = chunk.message?.content;
  return typeof content === "string" ? content : "";
}

function usageOf(chunk: OllamaChunk): ModelUsage {
  return { inputTokens: count(chunk.prompt_eval_count), outputTokens: count(chunk.eval_count) };
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function parseStructured<Schema extends z.ZodType>(schema: Schema, text: string): z.output<Schema> {
  let data: unknown;
  try {
    data = JSON.parse(stripFence(text));
  } catch {
    throw new SyntaxError("invalid json");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw parsed.error;
  return parsed.data;
}

function stripFence(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced?.[1] ?? trimmed;
}

/** Tells the model what to fix, without quoting its answer. That answer can be a secret. */
function describeMistake(error: unknown): string {
  const again = "Answer the request again with JSON that fits the schema.";
  if (error instanceof z.ZodError) {
    const lines = error.issues.map((issue) => {
      const path = issue.path.map(String).join(".") || "(root)";
      return `${path}: ${issue.code}`;
    });
    return `Your last answer had these problems:\n${lines.join("\n")}\n${again}`;
  }
  return `Your last answer was not valid JSON. ${again}`;
}

function outputSchema(schema: z.ZodType): Record<string, unknown> {
  let document: Record<string, unknown>;
  try {
    document = z.toJSONSchema(schema) as Record<string, unknown>;
  } catch {
    throw new ModelError("misconfigured", "The output schema cannot be sent to Ollama.");
  }
  const { $schema: _schema, ...rest } = document;
  return rest;
}

function readSettings(env: Env): OllamaSettings {
  return { baseUrl: readBaseUrl(env), keepAlive: readKeepAlive(env), slots: readSlots(env) };
}

function readSlots(env: Env): Record<ModelSlot, string> {
  const fast = env[SLOT_VARIABLES.fast]?.trim() ?? "";
  const world = env[SLOT_VARIABLES.world]?.trim() ?? "";
  const dialogue = env[SLOT_VARIABLES.dialogue]?.trim() ?? "";
  // The first name that is set fills the gaps, so three slots still load one model.
  const shared = fast || world || dialogue;
  if (!shared) {
    throw new ModelError(
      "misconfigured",
      "OLLAMA_MODEL_FAST is not set. Set it to a model you have pulled. OLLAMA_MODEL_WORLD and OLLAMA_MODEL_DIALOGUE fall back to it, so one model covers every slot.",
    );
  }
  return { fast: fast || shared, world: world || shared, dialogue: dialogue || shared };
}

function readKeepAlive(env: Env): KeepAlive {
  const raw = env.OLLAMA_KEEP_ALIVE?.trim();
  if (!raw) return DEFAULT_KEEP_ALIVE;
  if (/^-?\d+$/.test(raw)) return Number(raw);
  if (DURATION.test(raw)) return raw;
  throw new ModelError(
    "misconfigured",
    "OLLAMA_KEEP_ALIVE must be 0, a number of seconds, or a duration such as 5m.",
  );
}

function readBaseUrl(env: Env): string {
  const raw = env.OLLAMA_BASE_URL?.trim();
  if (!raw) return DEFAULT_BASE_URL;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw badBaseUrl();
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw badBaseUrl();
  // Userinfo would otherwise be copied into errors and the request line.
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

function badBaseUrl(): ModelError {
  return new ModelError(
    "misconfigured",
    "OLLAMA_BASE_URL must be an http(s) URL, for example http://127.0.0.1:11434.",
  );
}

function httpError(status: number, baseUrl: string, model: string): ModelError {
  if (status === 404) {
    return new ModelError(
      "misconfigured",
      `Ollama at ${baseUrl} returned HTTP 404 for ${model}. Pull it with \`ollama pull ${model}\`, or set OLLAMA_BASE_URL if this is the wrong server.`,
    );
  }
  return new ModelError(
    codeForStatus(status),
    `${idFor(model)} failed at ${baseUrl} (HTTP ${status}).`,
  );
}

function codeForStatus(status: number): ModelErrorCode {
  switch (status) {
    case 429:
      return "rate_limited";
    case 503:
    case 529:
      return "overloaded";
    case 400:
    case 401:
    case 402:
    case 403:
      return "misconfigured";
    default:
      return "unavailable";
  }
}

function asTransportError(
  error: unknown,
  baseUrl: string,
  signal: AbortSignal | undefined,
  modelId: string,
): ModelError {
  if (error instanceof ModelError) return error;
  if (signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
    return new ModelError("aborted", "The request was aborted");
  }
  // Node reports a refused connection as a TypeError. Anything else stays generic:
  // provider messages can echo the request.
  if (error instanceof TypeError) {
    return new ModelError(
      "unavailable",
      `Ollama is unreachable at ${baseUrl}. Start it with \`ollama serve\`, or set OLLAMA_BASE_URL.`,
    );
  }
  const name = error instanceof Error ? error.name : typeof error;
  return new ModelError("unavailable", `${modelId} failed: ${name}`);
}

function modelFor(settings: OllamaSettings, request: ModelRequest): string {
  return settings.slots[chooseModelSlot(request.task, request.routing)];
}

function idFor(model: string): string {
  return `ollama/${model}`;
}

async function discard(response: Response | undefined): Promise<void> {
  if (!response?.body) return;
  try {
    await response.body.cancel();
  } catch {
    // The body is not the result. Ignore a cancel racing a finished read.
  }
}
