import { readFileSync } from "node:fs";
import { inspect } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import { actionCheckSchema } from "@/contracts/server";
import {
  getModelProvider,
  ModelError,
  type ModelRequest,
  type ModelStreamEvent,
  type ModelTask,
} from "..";
import { FAKE_MODEL_ID } from "../fake";
import { createOllamaModelProvider, unloadOllamaModel } from "./ollama";

const SECRET = "The clock tower hides the spare charter.";
const SPOILER = "The mayor sold the ferry.";
const BASE = "http://127.0.0.1:11434";

const check = { roll: null, sceneKind: "action", isPivotal: false };

const sharedEnv = {
  OLLAMA_MODEL_FAST: "story-model",
};

const splitEnv = {
  OLLAMA_MODEL_FAST: "fast-model",
  OLLAMA_MODEL_WORLD: "world-model",
  OLLAMA_MODEL_DIALOGUE: "dialogue-model",
};

interface Sent {
  url: string;
  body: Record<string, unknown>;
  signal?: AbortSignal;
}

function request(task: ModelTask, extra: Partial<ModelRequest> = {}): ModelRequest {
  return {
    task,
    routing: { usageStop: "balanced" },
    system: "You are the Game Master.",
    messages: [{ role: "user", content: SECRET }],
    ...extra,
  };
}

function chatJson(content: string, status = 200): Response {
  return Response.json(
    {
      model: "example",
      message: { role: "assistant", content },
      done: true,
      done_reason: "stop",
      prompt_eval_count: 12,
      eval_count: 7,
    },
    { status },
  );
}

/** Two chunks, split mid-payload, so the parser cannot assume one read is one object. */
function ndjson(events: unknown[]): Response {
  const payload = `${events.map((event) => JSON.stringify(event)).join("\n")}\n`;
  const bytes = new TextEncoder().encode(payload);
  const mid = Math.max(1, Math.floor(bytes.length / 2));
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, mid));
      controller.enqueue(bytes.slice(mid));
      controller.close();
    },
  });
  return new Response(stream, { status: 200 });
}

function scriptedFetch(...responses: Array<Response | Error>) {
  const sent: Sent[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url =
      input instanceof Request ? input.url : input instanceof URL ? input.href : String(input);
    const raw = typeof init?.body === "string" ? init.body : "";
    sent.push({
      url,
      body: raw ? (JSON.parse(raw) as Record<string, unknown>) : {},
      signal: init?.signal ?? undefined,
    });
    const next = responses[sent.length - 1];
    if (next instanceof Error) throw next;
    if (!next) throw new Error("No scripted Ollama response");
    return next;
  };
  return { fetch: fetchImpl, sent };
}

const collect = (stream: AsyncIterable<ModelStreamEvent>) => Array.fromAsync(stream);

async function failure(run: Promise<unknown>): Promise<Error> {
  return run.then(
    () => {
      throw new Error("Expected a failure");
    },
    (error: Error) => error,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ollama adapter", () => {
  it("streams narration and ignores thinking text", async () => {
    const network = scriptedFetch(
      ndjson([
        { message: { role: "assistant", content: "The ", thinking: SPOILER }, done: false },
        { message: { role: "assistant", content: "road bent." }, done: false },
        {
          message: { role: "assistant", content: "" },
          done: true,
          done_reason: "stop",
          prompt_eval_count: 12,
          eval_count: 7,
        },
      ]),
    );
    const provider = createOllamaModelProvider(splitEnv, network);
    const events = await collect(provider.streamText(request("narration")));
    const deltas = events.filter((event) => event.type === "delta");
    const done = events.at(-1);

    expect(deltas.map((event) => (event.type === "delta" ? event.text : ""))).toEqual([
      "The ",
      "road bent.",
    ]);
    expect(done).toEqual({
      type: "done",
      text: "The road bent.",
      modelId: "ollama/world-model",
      usage: { inputTokens: 12, outputTokens: 7 },
    });
    expect(JSON.stringify(events)).not.toContain(SPOILER);
    expect(network.sent[0]).toMatchObject({
      url: `${BASE}/api/chat`,
      body: { model: "world-model", stream: true, keep_alive: "5m" },
    });
    expect(JSON.stringify(network.sent[0]?.body)).toContain(SECRET);
  });

  it("uses one model for every slot when only the fast name is set", async () => {
    const network = scriptedFetch(chatJson("Noted."), chatJson("Noted."), chatJson("Noted."));
    const provider = createOllamaModelProvider(sharedEnv, network);
    await provider.generateText(request("summary"));
    await provider.generateText(request("narration"));
    await provider.generateText(
      request("narration", { routing: { usageStop: "saver", deepScene: true } }),
    );
    expect(network.sent.map(({ body }) => body.model)).toEqual([
      "story-model",
      "story-model",
      "story-model",
    ]);
  });

  it("sends the slot's own model when it is set", async () => {
    const network = scriptedFetch(chatJson("Noted."), chatJson("Noted."), chatJson("Noted."));
    const provider = createOllamaModelProvider(splitEnv, network);
    await provider.generateText(request("summary"));
    await provider.generateText(request("narration"));
    await provider.generateText(
      request("narration", { routing: { usageStop: "saver", deepScene: true } }),
    );
    expect(network.sent.map(({ body }) => body.model)).toEqual([
      "fast-model",
      "world-model",
      "dialogue-model",
    ]);
  });

  it("validates structured output and sends the schema", async () => {
    const network = scriptedFetch(chatJson(JSON.stringify(check)));
    const provider = createOllamaModelProvider(sharedEnv, network);
    const result = await provider.generateObject({
      ...request("action_check"),
      schema: actionCheckSchema,
    });
    expect(result).toMatchObject({ object: check, modelId: "ollama/story-model" });
    const format = network.sent[0]?.body.format as Record<string, unknown>;
    expect(format.type).toBe("object");
    expect(format).not.toHaveProperty("$schema");
    expect(JSON.stringify(format)).toContain("sceneKind");
    expect(network.sent[0]?.body.keep_alive).toBe("5m");
  });

  it("retries once when the JSON is malformed, then accepts a valid object", async () => {
    const network = scriptedFetch(chatJson("not json"), chatJson(JSON.stringify(check)));
    const provider = createOllamaModelProvider(sharedEnv, network);
    const result = await provider.generateObject({
      ...request("action_check"),
      schema: actionCheckSchema,
    });
    expect(result.object).toEqual(check);
    expect(network.sent).toHaveLength(2);
    const retry = network.sent[1]?.body.messages as { content: string }[];
    expect(retry.at(-1)?.content).toContain("not valid JSON");
    expect(JSON.stringify(retry)).not.toContain("not json");
  });

  it("retries once when the object misses the schema", async () => {
    const network = scriptedFetch(chatJson("{}"), chatJson(JSON.stringify(check)));
    const provider = createOllamaModelProvider(sharedEnv, network);
    const result = await provider.generateObject({
      ...request("action_check"),
      schema: actionCheckSchema,
    });
    expect(result.object).toEqual(check);
    const retry = network.sent[1]?.body.messages as { content: string }[];
    expect(retry.at(-1)?.content).toContain("sceneKind");
    expect(retry.at(-1)?.content).not.toContain("{}");
  });

  it("sends numeric keep_alive 0 when OLLAMA_KEEP_ALIVE=0", async () => {
    const network = scriptedFetch(chatJson("Noted."));
    const provider = createOllamaModelProvider({ ...sharedEnv, OLLAMA_KEEP_ALIVE: "0" }, network);
    await provider.generateText(request("summary"));
    expect(network.sent[0]?.body.keep_alive).toBe(0);
  });

  it("fails with ModelError and does not leak the prompt or the reply", async () => {
    const logs = (["error", "warn", "log", "info"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );
    const ask = { ...request("action_check"), schema: actionCheckSchema };
    const errors = [
      await failure(
        createOllamaModelProvider(
          sharedEnv,
          scriptedFetch(chatJson(SPOILER), chatJson(SPOILER)),
        ).generateObject(ask),
      ),
      await failure(
        createOllamaModelProvider(
          sharedEnv,
          scriptedFetch(new Response(SECRET, { status: 500 })),
        ).generateText(request("summary")),
      ),
      await failure(
        collect(
          createOllamaModelProvider(
            sharedEnv,
            scriptedFetch(new Response(SECRET, { status: 404 })),
          ).streamText(request("narration")),
        ),
      ),
      await failure(
        createOllamaModelProvider(sharedEnv, scriptedFetch(new TypeError(SECRET))).generateText(
          request("summary"),
        ),
      ),
    ];

    expect(errors[0]).toMatchObject({ code: "invalid_output" });
    expect(errors[1]).toMatchObject({
      code: "unavailable",
      message: expect.stringContaining(`${BASE}`) as string,
    });
    expect(errors[1]?.message).toContain("HTTP 500");
    expect(errors[2]).toMatchObject({
      code: "misconfigured",
      message: expect.stringContaining("HTTP 404") as string,
    });
    expect(errors[2]?.message).toContain("ollama pull story-model");
    expect(errors[3]).toMatchObject({
      code: "unavailable",
      message: expect.stringContaining(`Ollama is unreachable at ${BASE}`) as string,
    });
    for (const error of errors) expect(error.cause).toBeUndefined();

    const written = inspect([errors, logs.map((log) => log.mock.calls)], { depth: 20 });
    expect(written).toContain("ModelError");
    expect(written).not.toContain(SECRET);
    expect(written).not.toContain(SPOILER);
  });

  it("stops before the request when the caller already aborted", async () => {
    const network = scriptedFetch(chatJson("Late."));
    const provider = createOllamaModelProvider(sharedEnv, network);
    await expect(
      provider.generateText(request("summary", { signal: AbortSignal.abort() })),
    ).rejects.toMatchObject({ code: "aborted" });
    expect(network.sent).toHaveLength(0);
  });

  it("cancels the request when the reader stops early", async () => {
    const network = scriptedFetch(
      ndjson([
        { message: { content: "The " }, done: false },
        { message: { content: "road." }, done: false },
        { message: { content: "" }, done: true, done_reason: "stop" },
      ]),
    );
    const provider = createOllamaModelProvider(sharedEnv, network);
    for await (const event of provider.streamText(request("narration"))) {
      expect(event.type).toBe("delta");
      break;
    }
    expect(network.sent[0]?.signal?.aborted).toBe(true);
  });

  it("reports an empty reply and a stream that never finishes", async () => {
    const empty = createOllamaModelProvider(sharedEnv, scriptedFetch(chatJson("  ")));
    await expect(empty.generateText(request("summary"))).rejects.toMatchObject({
      code: "unavailable",
    });
    const cut = createOllamaModelProvider(
      sharedEnv,
      scriptedFetch(ndjson([{ message: { content: "The " }, done: false }])),
    );
    await expect(collect(cut.streamText(request("narration")))).rejects.toMatchObject({
      code: "unavailable",
    });
  });
});

describe("unloadOllamaModel", () => {
  it("sends keep_alive 0 once per loaded model", async () => {
    const shared = scriptedFetch(chatJson(""));
    await unloadOllamaModel(undefined, {
      env: { MODEL_PROVIDER: "ollama", ...sharedEnv, OLLAMA_KEEP_ALIVE: "5m" },
      fetch: shared.fetch,
    });
    expect(shared.sent.map(({ url, body }) => ({ url, body }))).toEqual([
      { url: `${BASE}/api/generate`, body: { model: "story-model", keep_alive: 0 } },
    ]);

    const split = scriptedFetch(chatJson(""), chatJson(""), chatJson(""));
    await unloadOllamaModel(undefined, {
      env: { MODEL_PROVIDER: "ollama", ...splitEnv },
      fetch: split.fetch,
    });
    expect(split.sent.map(({ body }) => body)).toEqual([
      { model: "fast-model", keep_alive: 0 },
      { model: "world-model", keep_alive: 0 },
      { model: "dialogue-model", keep_alive: 0 },
    ]);
  });

  it("unloads the named model and no others", async () => {
    const network = scriptedFetch(chatJson(""));
    await unloadOllamaModel("story-model", {
      env: { MODEL_PROVIDER: "ollama" },
      fetch: network.fetch,
    });
    expect(network.sent[0]?.body).toEqual({ model: "story-model", keep_alive: 0 });
  });

  it.each(["router", "fake", ""])("does nothing when MODEL_PROVIDER is %j", async (kind) => {
    const network = scriptedFetch(new TypeError("offline"));
    await expect(
      unloadOllamaModel("story-model", {
        env: { MODEL_PROVIDER: kind, OLLAMA_BASE_URL: "not a url" },
        fetch: network.fetch,
      }),
    ).resolves.toBeUndefined();
    expect(network.sent).toHaveLength(0);
  });

  it("rejects with ModelError when Ollama is offline", async () => {
    const network = scriptedFetch(new TypeError(SECRET));
    const error = await failure(
      unloadOllamaModel("story-model", {
        env: { MODEL_PROVIDER: "ollama", OLLAMA_BASE_URL: `${BASE}/` },
        fetch: network.fetch,
      }),
    );
    expect(error).toBeInstanceOf(ModelError);
    expect(error).toMatchObject({
      code: "unavailable",
      message: expect.stringContaining(`Ollama is unreachable at ${BASE}`) as string,
    });
    expect(error.message).not.toContain(SECRET);
    expect(error.cause).toBeUndefined();
  });
});

describe("ollama configuration", () => {
  it("fails at creation when no model is set, without calling the network", () => {
    const network = scriptedFetch();
    expect(() => createOllamaModelProvider({}, network)).toThrow(
      expect.objectContaining({
        code: "misconfigured",
        message: expect.stringContaining("OLLAMA_MODEL_FAST") as string,
      }),
    );
    expect(network.sent).toHaveLength(0);
  });

  it("names OLLAMA_BASE_URL and OLLAMA_KEEP_ALIVE without echoing the value", () => {
    expect(() =>
      createOllamaModelProvider({ ...sharedEnv, OLLAMA_BASE_URL: "super-secret-value" }),
    ).toThrow(expect.objectContaining({ message: expect.stringContaining("OLLAMA_BASE_URL") }));
    try {
      createOllamaModelProvider({ ...sharedEnv, OLLAMA_BASE_URL: "super-secret-value" });
    } catch (error) {
      expect(inspect(error)).not.toContain("super-secret-value");
    }
    expect(() => createOllamaModelProvider({ ...sharedEnv, OLLAMA_KEEP_ALIVE: "forever" })).toThrow(
      expect.objectContaining({ message: expect.stringContaining("OLLAMA_KEEP_ALIVE") }),
    );
  });

  it("strips credentials from the URL it calls and from the error", async () => {
    const network = scriptedFetch(new TypeError("offline"));
    const error = await failure(
      createOllamaModelProvider(
        { ...sharedEnv, OLLAMA_BASE_URL: "http://user:super-secret-value@127.0.0.1:18080" },
        network,
      ).generateText(request("summary")),
    );
    expect(network.sent[0]?.url).toBe("http://127.0.0.1:18080/api/chat");
    expect(error.message).toContain("http://127.0.0.1:18080");
    expect(error.message).not.toContain("super-secret-value");
  });

  it("keeps the development default on the fake provider", async () => {
    const result = await getModelProvider({ NODE_ENV: "development" }).generateText(
      request("summary"),
    );
    expect(result.modelId).toBe(FAKE_MODEL_ID);
    expect(() => getModelProvider({ NODE_ENV: "development", MODEL_PROVIDER: "acme" })).toThrow(
      /ollama/,
    );
    expect(() => getModelProvider({ NODE_ENV: "production", MODEL_PROVIDER: "ollama" })).toThrow(
      /OLLAMA_MODEL_FAST/,
    );
  });

  it("selects the adapter only when MODEL_PROVIDER is ollama", async () => {
    const network = scriptedFetch(chatJson("Hello."));
    const provider = getModelProvider(
      { NODE_ENV: "production", MODEL_PROVIDER: "ollama", OLLAMA_MODEL_FAST: "story-model" },
      { fetch: network.fetch },
    );
    expect(await provider.generateText(request("summary"))).toMatchObject({
      text: "Hello.",
      modelId: "ollama/story-model",
    });
  });

  it("documents the local settings", () => {
    const example = readFileSync(".env.example", "utf8");
    for (const line of [
      "OLLAMA_BASE_URL=http://127.0.0.1:11434",
      "OLLAMA_MODEL_FAST=",
      "OLLAMA_MODEL_WORLD=",
      "OLLAMA_MODEL_DIALOGUE=",
      "OLLAMA_KEEP_ALIVE=5m",
      "18GB M3 Pro",
    ]) {
      expect(example).toContain(line);
    }
  });
});
