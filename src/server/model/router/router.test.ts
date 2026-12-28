import { inspect } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import { actionCheckSchema, generatedWorldSchema, sceneOutcomeSchema } from "@/contracts/server";
import { createModelRouter } from ".";
import { createFakeModelProvider } from "../fake";
import type { ModelRequest, ModelStreamEvent, ModelTask } from "../provider";
import {
  FAKE_PROVIDERS,
  fakeNetwork,
  json,
  rateLimited,
  sse,
  type FakeProvider,
  type FakeProviderName,
} from "./test-providers";

const { anthropic, google, groq, xai } = FAKE_PROVIDERS;
const PROVIDER_NAMES = Object.keys(FAKE_PROVIDERS) as FakeProviderName[];

const FAKE_KEYS = {
  ANTHROPIC_API_KEY: "not-a-real-key",
  GEMINI_API_KEY: "not-a-real-key",
  GROQ_API_KEY: "not-a-real-key",
  XAI_API_KEY: "not-a-real-key",
};

/** The three slots hold different models, so the answer shows which slot ran. */
const ENV = {
  ...FAKE_KEYS,
  FAST_MODEL: groq.modelId,
  WORLD_MODEL: xai.modelId,
  DIALOGUE_MODEL: anthropic.modelId,
};

const everySlot = (primary: FakeProvider, backup?: FakeProvider) => ({
  ...FAKE_KEYS,
  FAST_MODEL: primary.modelId,
  WORLD_MODEL: primary.modelId,
  DIALOGUE_MODEL: primary.modelId,
  FAST_BACKUP_MODEL: backup?.modelId,
  WORLD_BACKUP_MODEL: backup?.modelId,
  DIALOGUE_BACKUP_MODEL: backup?.modelId,
});

const SECRET_PROMPT = "The lighthouse keeper is the missing king.";

const request = (task: ModelTask, extra: Partial<ModelRequest> = {}): ModelRequest => ({
  task,
  routing: { usageTier: 2 },
  system: "You are the Game Master.",
  messages: [{ role: "user", content: SECRET_PROMPT }],
  ...extra,
});

const check = { roll: null, sceneKind: "action", isPivotal: false };
const askForCheck = { ...request("action_check"), schema: actionCheckSchema };

const collect = (stream: AsyncIterable<ModelStreamEvent>) => Array.fromAsync(stream);

/** What a reader who honours `reset` ends up with. */
const visibleText = (events: ModelStreamEvent[]) =>
  events.reduce((text, event) => {
    if (event.type === "reset") return "";
    return event.type === "delta" ? text + event.text : text;
  }, "");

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

describe.each(PROVIDER_NAMES)("%s", (name) => {
  const provider: FakeProvider = FAKE_PROVIDERS[name];
  const other: FakeProvider = name === "groq" ? xai : groq;

  it("returns text and usage", async () => {
    const network = fakeNetwork(json(provider.reply("The tide turned.")));
    const router = createModelRouter(everySlot(provider), network);
    expect(await router.generateText(request("summary"))).toEqual({
      text: "The tide turned.",
      modelId: provider.modelId,
      usage: { inputTokens: 12, outputTokens: 7 },
    });
    const [sent] = network.sent;
    expect(sent?.url.host).toBe(provider.host);
    expect(sent?.headers.get(provider.keyHeader)).toContain("not-a-real-key");
    expect(JSON.stringify(sent?.body)).toContain("You are the Game Master.");
    expect(JSON.stringify(sent?.body)).toContain(SECRET_PROMPT);
  });

  it.each([
    ["world_bible", generatedWorldSchema],
    ["action_check", actionCheckSchema],
    ["scene_outcome", sceneOutcomeSchema],
  ] as const)("sends and validates the %s contract", async (task, schema) => {
    const { object } = await createFakeModelProvider().generateObject({ ...request(task), schema });
    const network = fakeNetwork(json(provider.reply(JSON.stringify(object))));
    const router = createModelRouter(everySlot(provider), network);
    const result = await router.generateObject({ ...request(task), schema });
    expect(result.object).toEqual(object);

    const sent = JSON.stringify(provider.schemaIn(network.sent[0]?.body as never));
    expect(sent).toContain('"additionalProperties":false');
    // Anthropic answers 400 to these.
    expect(sent).not.toContain('"oneOf"');
    if (name === "anthropic") expect(sent).not.toMatch(/"(minimum|maximum|maxItems)":/);
  });

  it("streams text", async () => {
    const chunks = ["The ", "tide ", "turned."];
    const network = fakeNetwork(sse([...provider.streamText(chunks), ...provider.streamEnd]));
    const router = createModelRouter(everySlot(provider), network);
    expect(await collect(router.streamText(request("narration")))).toEqual([
      ...chunks.map((text) => ({ type: "delta", text })),
      {
        type: "done",
        text: "The tide turned.",
        modelId: provider.modelId,
        usage: { inputTokens: 12, outputTokens: 7 },
      },
    ]);
  });

  it("switches to the backup on a 429, without a reset when nothing was shown", async () => {
    const text = fakeNetwork(rateLimited(), json(other.reply("Backup.")));
    const env = everySlot(provider, other);
    expect(await createModelRouter(env, text).generateText(request("summary"))).toMatchObject({
      text: "Backup.",
      modelId: other.modelId,
    });

    const object = fakeNetwork(rateLimited(), json(other.reply(JSON.stringify(check))));
    expect(await createModelRouter(env, object).generateObject(askForCheck)).toMatchObject({
      object: check,
      modelId: other.modelId,
    });

    const stream = fakeNetwork(
      rateLimited(),
      sse([...other.streamText(["Backup."]), ...other.streamEnd]),
    );
    const events = await collect(createModelRouter(env, stream).streamText(request("narration")));
    expect(events).toMatchObject([
      { type: "delta", text: "Backup." },
      { type: "done", text: "Backup.", modelId: other.modelId },
    ]);
  });

  it("drops partial text when a 429 arrives mid-stream", async () => {
    const network = fakeNetwork(
      sse([...provider.streamText(["The tide "]), provider.streamRateLimit]),
      sse([...other.streamText(["The tide ", "turned."]), ...other.streamEnd]),
    );
    const router = createModelRouter(everySlot(provider, other), network);
    const events = await collect(router.streamText(request("narration")));
    expect(events.map((event) => event.type)).toEqual(["delta", "reset", "delta", "delta", "done"]);
    expect(visibleText(events)).toBe("The tide turned.");
    expect(events.at(-1)).toMatchObject({ text: "The tide turned.", modelId: other.modelId });
  });

  it("reports a refusal", async () => {
    const env = everySlot(provider, other);
    const text = createModelRouter(env, fakeNetwork(json(provider.refusal)));
    await expect(text.generateText(request("summary"))).rejects.toMatchObject({ code: "refused" });
    const object = createModelRouter(env, fakeNetwork(json(provider.refusal)));
    await expect(object.generateObject(askForCheck)).rejects.toMatchObject({ code: "refused" });
  });
});

describe("routing", () => {
  it("sends each call to the model in its slot", async () => {
    const network = fakeNetwork(
      json(groq.reply("Summary.")),
      sse([...xai.streamText(["Prose."]), ...xai.streamEnd]),
      sse([...anthropic.streamText(["Deep."]), ...anthropic.streamEnd]),
    );
    const router = createModelRouter(ENV, network);
    await router.generateText(request("summary"));
    await collect(router.streamText(request("narration")));
    await collect(
      router.streamText(request("narration", { routing: { usageTier: 1, deepScene: true } })),
    );
    expect(network.sent.map(({ url }) => url.host)).toEqual([groq.host, xai.host, anthropic.host]);
  });

  it("keeps stories out of xAI's stored responses", async () => {
    const network = fakeNetwork(json(xai.reply("Text.")));
    await createModelRouter(everySlot(xai), network).generateText(request("summary"));
    expect(network.sent[0]?.body).toMatchObject({ store: false });
  });

  it("leaves room for reasoning above the caller's output limit", async () => {
    const network = fakeNetwork(json(anthropic.reply("Text.")), json(xai.reply("Text.")));
    const limited = request("summary", { maxOutputTokens: 500 });
    await createModelRouter(everySlot(anthropic), network).generateText(limited);
    expect(network.sent[0]?.body).toMatchObject({ max_tokens: 4596 });
  });
});

describe("structured output", () => {
  it("retries once and tells the model what was wrong", async () => {
    const network = fakeNetwork(
      json(groq.reply(JSON.stringify({ ...check, sceneKind: "picnic" }))),
      json(groq.reply(JSON.stringify(check))),
    );
    const { object } = await createModelRouter(ENV, network).generateObject(askForCheck);
    expect(object).toEqual(check);
    const messages = network.sent[1]?.body.messages as { role: string; content: string }[];
    expect(messages.map(({ role }) => role)).toEqual(["system", "user", "user"]);
    expect(messages[2]?.content).toContain("sceneKind");
  });

  it("gives up after the second malformed answer", async () => {
    const network = fakeNetwork(json(groq.reply("not json")), json(groq.reply("{}")));
    const router = createModelRouter(everySlot(groq, xai), network);
    await expect(router.generateObject(askForCheck)).rejects.toMatchObject({
      code: "invalid_output",
    });
    expect(network.sent).toHaveLength(2);
  });

  it("shares the one retry between a model and its backup", async () => {
    const network = fakeNetwork(json(groq.reply("{}")), rateLimited(), json(xai.reply("{}")));
    const router = createModelRouter(everySlot(groq, xai), network);
    await expect(router.generateObject(askForCheck)).rejects.toMatchObject({
      code: "invalid_output",
    });
    expect(network.sent.map(({ url }) => url.host)).toEqual([groq.host, groq.host, xai.host]);
  });
});

describe("failures", () => {
  it("reports a rate limit when there is no backup, or the backup is limited too", async () => {
    const alone = createModelRouter(everySlot(groq), fakeNetwork(rateLimited()));
    await expect(alone.generateText(request("summary"))).rejects.toMatchObject({
      code: "rate_limited",
    });

    const both = fakeNetwork(
      sse([...groq.streamText(["The "]), groq.streamRateLimit]),
      rateLimited(),
    );
    const events: ModelStreamEvent[] = [];
    const run = async () => {
      const router = createModelRouter(everySlot(groq, xai), both);
      for await (const event of router.streamText(request("narration"))) events.push(event);
    };
    await expect(run()).rejects.toMatchObject({ code: "rate_limited" });
    expect(visibleText(events)).toBe("");
  });

  it.each([
    [400, "misconfigured"],
    [401, "misconfigured"],
    [404, "misconfigured"],
    [500, "unavailable"],
    [529, "unavailable"],
  ])("maps HTTP %i to %s without trying the backup", async (status, code) => {
    const network = fakeNetwork(json({ error: { type: "x", message: "No" } }, status));
    const router = createModelRouter(everySlot(anthropic, xai), network);
    await expect(router.generateText(request("summary"))).rejects.toMatchObject({ code });
    expect(network.sent).toHaveLength(1);
  });

  it("fails when a stream ends early or a reply is empty", async () => {
    const cut = createModelRouter(ENV, fakeNetwork(sse(xai.streamText(["The tide "]))));
    await expect(collect(cut.streamText(request("narration")))).rejects.toMatchObject({
      code: "unavailable",
    });
    const empty = createModelRouter(ENV, fakeNetwork(json(groq.reply(""))));
    await expect(empty.generateText(request("summary"))).rejects.toMatchObject({
      code: "unavailable",
    });
  });

  it("keeps prompts and model output out of errors and logs", async () => {
    const logs = (["error", "warn", "log", "info"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );
    const spoiler = "The mayor did it.";
    const malformed = () => json(groq.reply(JSON.stringify({ sceneKind: spoiler })));
    const errors = [
      await failure(
        createModelRouter(ENV, fakeNetwork(malformed(), malformed())).generateObject(askForCheck),
      ),
      await failure(
        createModelRouter(ENV, fakeNetwork(json({}, 500))).generateText(request("summary")),
      ),
      await failure(
        collect(
          createModelRouter(ENV, fakeNetwork(json({}, 500))).streamText(request("narration")),
        ),
      ),
      await failure(createModelRouter(ENV, fakeNetwork()).generateText(request("summary"))),
    ];
    const written = inspect([errors, logs.map((log) => log.mock.calls)], { depth: 20 });
    expect(written).toContain("ModelError");
    expect(written).not.toContain(SECRET_PROMPT);
    expect(written).not.toContain(spoiler);
    expect(written).not.toContain("not-a-real-key");
  });
});

describe("abort", () => {
  it("reports an abort before and during a call", async () => {
    const before = createModelRouter(ENV, fakeNetwork(json(groq.reply("Late."))));
    await expect(
      before.generateText(request("summary", { signal: AbortSignal.abort() })),
    ).rejects.toMatchObject({ code: "aborted" });

    const controller = new AbortController();
    const network = fakeNetwork(sse(xai.streamText(["The tide "]), { hangs: true }));
    const events = createModelRouter(everySlot(xai, groq), network)
      .streamText(request("narration", { signal: controller.signal }))
      [Symbol.asyncIterator]();
    expect(await events.next()).toMatchObject({ value: { type: "delta" } });
    controller.abort();
    await expect(events.next()).rejects.toMatchObject({ code: "aborted" });
  });

  it("cancels the request when the reader stops early", async () => {
    const network = fakeNetwork(sse(xai.streamText(["The tide "]), { hangs: true }));
    for await (const event of createModelRouter(ENV, network).streamText(request("narration"))) {
      expect(event.type).toBe("delta");
      break;
    }
    expect(network.sent[0]?.signal?.aborted).toBe(true);
  });
});

describe("configuration", () => {
  it("accepts a full configuration without calling anyone", () => {
    const network = fakeNetwork();
    expect(createModelRouter(everySlot(google, xai), network)).toBeDefined();
    expect(network.sent).toHaveLength(0);
  });

  it.each([
    ["a missing model", { WORLD_MODEL: "" }, "WORLD_MODEL is not set"],
    ["a missing key", { XAI_API_KEY: undefined }, "WORLD_MODEL needs XAI_API_KEY"],
    [
      "a backup without its key",
      { FAST_BACKUP_MODEL: google.modelId, GEMINI_API_KEY: "" },
      "FAST_BACKUP_MODEL needs GEMINI_API_KEY",
    ],
    ["an unknown provider", { FAST_MODEL: "acme/model" }, "FAST_MODEL must look like"],
    ["an inherited property name", { FAST_MODEL: "constructor/x" }, "FAST_MODEL must look like"],
    ["a model without a provider", { FAST_MODEL: "grok-4.7" }, "FAST_MODEL must look like"],
    ["a provider without a model", { FAST_MODEL: "xai/" }, "FAST_MODEL must look like"],
  ])("names the variable to fix for %s", (_, change, message) => {
    expect(() => createModelRouter({ ...ENV, ...change })).toThrow(
      expect.objectContaining({
        code: "misconfigured",
        message: expect.stringContaining(message) as string,
      }),
    );
  });
});
