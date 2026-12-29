import { readFileSync } from "node:fs";
import { inspect, parseEnv } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { actionCheckSchema, generatedWorldSchema, sceneOutcomeSchema } from "@/contracts/server";
import { createModelRouter } from ".";
import { createFakeModelProvider } from "../fake";
import type { ModelRequest, ModelStreamEvent, ModelTask } from "../provider";
import {
  FAKE_PROVIDERS,
  fakeNetwork,
  googleRateLimited,
  json,
  overloaded,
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
  routing: { usageStop: "balanced" },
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

  it.each([
    ["a rate limit", rateLimited],
    ["an overload", overloaded],
  ])("switches to the backup on %s, without a reset when nothing was shown", async (_, busy) => {
    const text = fakeNetwork(busy(), json(other.reply("Backup.")));
    const env = everySlot(provider, other);
    expect(await createModelRouter(env, text).generateText(request("summary"))).toMatchObject({
      text: "Backup.",
      modelId: other.modelId,
    });

    const object = fakeNetwork(busy(), json(other.reply(JSON.stringify(check))));
    expect(await createModelRouter(env, object).generateObject(askForCheck)).toMatchObject({
      object: check,
      modelId: other.modelId,
    });

    const stream = fakeNetwork(busy(), sse([...other.streamText(["Backup."]), ...other.streamEnd]));
    const events = await collect(createModelRouter(env, stream).streamText(request("narration")));
    expect(events).toMatchObject([
      { type: "delta", text: "Backup." },
      { type: "done", text: "Backup.", modelId: other.modelId },
    ]);
  });

  it.each([
    ["a rate limit", provider.streamRateLimit],
    ["an overload", provider.streamOverload],
  ])("drops partial text when %s arrives mid-stream", async (_, busy) => {
    const network = fakeNetwork(
      sse([...provider.streamText(["The tide "]), busy]),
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
      router.streamText(request("narration", { routing: { usageStop: "saver", deepScene: true } })),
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
  ])("maps HTTP %i to %s without trying the backup", async (status, code) => {
    const network = fakeNetwork(json({ error: { type: "x", message: "No" } }, status));
    const router = createModelRouter(everySlot(anthropic, xai), network);
    await expect(router.generateText(request("summary"))).rejects.toMatchObject({ code });
    expect(network.sent).toHaveLength(1);
  });

  it.each([
    ["rate limit, then overload", [rateLimited, overloaded], "overloaded"],
    ["overload, then rate limit", [overloaded, rateLimited], "overloaded"],
    ["overload twice", [overloaded, () => overloaded(529)], "overloaded"],
    ["rate limit, then a bad key", [rateLimited, () => json({}, 401)], "misconfigured"],
  ])("reports %s as %s", async (_, replies, code) => {
    const network = fakeNetwork(...replies);
    const failed = await failure(
      createModelRouter(everySlot(google, xai), network).generateText(request("summary")),
    );
    expect(failed).toMatchObject({ code, retryAt: undefined });
    expect(network.sent).toHaveLength(2);
  });

  describe("retry time", () => {
    // Noon in California, where Google's day ends 12 hours later.
    const NOW = new Date("2026-07-15T19:00:00Z");
    const MIDNIGHT = new Date("2026-07-16T07:00:00Z");
    const seconds = (count: number) => new Date(NOW.getTime() + count * 1000);
    const twoGoogles = {
      ...everySlot(google),
      FAST_BACKUP_MODEL: "google/gemini-3.6-flash",
    };

    beforeEach(() => {
      vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const minute = (delay: string) => googleRateLimited(delay, "PerMinute");
    const day = () => googleRateLimited("3s", "PerDay");

    it.each([
      ["the sooner of two waits", minute("40s"), minute("12.5s"), seconds(12.5)],
      ["the minute limit over the daily one", day(), minute("40s"), seconds(40)],
      ["midnight Pacific when both days are spent", day(), day(), MIDNIGHT],
    ])("is %s", async (_, first, second, retryAt) => {
      const network = fakeNetwork(first, second);
      const failed = await failure(
        createModelRouter(twoGoogles, network).generateText(request("summary")),
      );
      expect(failed).toMatchObject({ code: "rate_limited", retryAt });
      expect(failed.message).toContain("google/gemini-helium");
      expect(failed.message).toContain("google/gemini-3.6-flash");
    });

    it("comes from a rate limit inside a stream", async () => {
      const { error } = (await minute("20s").json()) as { error: object };
      const network = fakeNetwork(sse([...google.streamText(["The "]), { error }]));
      const router = createModelRouter(everySlot(google), network);
      expect(await failure(collect(router.streamText(request("narration"))))).toMatchObject({
        code: "rate_limited",
        retryAt: seconds(20),
      });
    });

    it("comes from the retry-after header of other providers", async () => {
      const limited = Response.json(
        { error: { type: "rate_limit_error", message: "Slow down" } },
        { status: 429, headers: { "retry-after": "30" } },
      );
      const router = createModelRouter(everySlot(groq), fakeNetwork(limited));
      expect(await failure(router.generateText(request("summary")))).toMatchObject({
        retryAt: seconds(30),
      });
    });

    it.each([
      ["2026-01-15T12:00:00Z", "2026-01-16T08:00:00Z"],
      ["2026-07-16T07:00:00Z", "2026-07-17T07:00:00Z"],
      ["2026-03-08T09:00:00Z", "2026-03-09T07:00:00Z"],
      ["2026-11-01T08:00:00Z", "2026-11-02T08:00:00Z"],
    ])("finds the midnight after %s, across daylight saving", async (now, midnight) => {
      vi.setSystemTime(now);
      const router = createModelRouter(everySlot(google), fakeNetwork(day()));
      expect(await failure(router.generateText(request("summary")))).toMatchObject({
        retryAt: new Date(midnight),
      });
    });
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
  it("needs only a Gemini key for the models .env.example suggests", () => {
    const example = parseEnv(readFileSync(".env.example", "utf8"));
    expect(() => createModelRouter(example)).toThrow("FAST_MODEL needs GEMINI_API_KEY");
    expect(
      createModelRouter({ ...example, GEMINI_API_KEY: FAKE_KEYS.GEMINI_API_KEY }),
    ).toBeDefined();

    const models = Object.entries(example).filter(([name]) => name.endsWith("_MODEL"));
    expect(models).toHaveLength(6);
    // Each model has its own free quota, so no two slots share one.
    expect(new Set(models.map(([, id]) => id)).size).toBe(6);
  });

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
