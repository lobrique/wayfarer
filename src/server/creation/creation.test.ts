import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createWorldEventSchema,
  readJsonLines,
  type CreateWorldEvent,
  type CreateWorldRequest,
} from "@/contracts";
import { emptyStateDiff, generatedWorldSchema, type GeneratedWorld } from "@/contracts/server";
import type { DbConnection } from "@/db/client";
import { worlds } from "@/db/schema";
import { ModelError } from "@/server/model";
import {
  createFakeModelProvider,
  FAKE_MODEL_ID,
  type FakeModelProvider,
} from "@/server/model/fake";
import { loadDrawerData, loadLibrary, loadPlayData } from "@/server/world-data/load";
import { createTestDb } from "@/test/db";
import { testCreateWorldRequest } from "@/test/create-world-request";
import { startCreation, streamCreation } from "./create-world";
import { generateWorld } from "./generate";
import { saveWorld } from "./save";

const request = testCreateWorldRequest;

/** The fake's own world, with every secret replaced by a marker that is easy to find. */
async function worldWithMarkedSecrets(): Promise<GeneratedWorld> {
  const { object } = await createFakeModelProvider().generateObject({
    task: "world_bible",
    routing: { usageStop: "balanced" },
    system: "",
    messages: [],
    schema: generatedWorldSchema,
  });
  return {
    ...object,
    bible: {
      ...object.bible,
      hiddenPlot: {
        truth: "SECRET-truth",
        antagonist: "SECRET-antagonist",
        developments: ["SECRET-development"],
        clues: ["SECRET-clue"],
      },
    },
    npcs: object.npcs.map((npc) => ({
      ...npc,
      knownFacts: [
        { text: "You arrived on foot.", isSecret: false },
        { text: "SECRET-fact", isSecret: true },
      ],
    })),
  };
}

async function eventsOf(stream: ReadableStream<Uint8Array>) {
  return Array.fromAsync(readJsonLines(stream, createWorldEventSchema));
}

describe("creating a world", () => {
  let connection: DbConnection;

  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(async () => {
    await connection.db.delete(worlds);
  });

  const create = (input: CreateWorldRequest, provider: FakeModelProvider) =>
    startCreation(input, { db: connection.db, provider }, "primary");
  const worldCount = () => connection.db.$count(worlds);

  it("saves the world, its cast and the opening scene as turn 0", async () => {
    const input = request({ openingPremise: "A bell rings under the lake." }, { tone: "Wry" });
    const provider = createFakeModelProvider();
    const worldId = await create(input, provider).result;

    const row = await connection.db.query.worlds.findFirst({
      with: {
        character: { with: { traits: true } },
        npcs: true,
        inventory: true,
        factions: true,
        scenes: true,
      },
    });
    expect(row).toMatchObject({
      id: worldId,
      title: input.title,
      titleSeed: input.titleSeed,
      genre: "Frontier fantasy",
      preset: input.preset,
      ...input.settings,
      toneCustom: "Wry",
      turnCount: 0,
      endedAt: null,
      character: {
        name: input.character.name,
        bio: input.character.bio,
        pronouns: "he/him",
        currentStatus: "Road-weary but unhurt",
      },
    });
    expect(row!.worldBible.hiddenPlot).not.toBeNull();
    expect([row!.npcs, row!.inventory, row!.factions].map((list) => list.length)).toEqual([
      1, 1, 1,
    ]);
    expect(row!.scenes).toHaveLength(1);
    expect(row!.scenes[0]).toMatchObject({
      turnNumber: 0,
      requestId: input.requestId,
      userAction: null,
      rngResult: null,
      stateBefore: null,
      stateDiff: emptyStateDiff(),
      modelUsed: FAKE_MODEL_ID,
      choices: [{ id: "1" }, { id: "2" }, { id: "3" }],
    });
    expect(provider.calls[0]!.messages[0]!.content).toContain("A bell rings under the lake.");
    expect(provider.calls.map((call) => call.routing.usageStop)).toEqual([
      "balanced",
      "balanced",
      "balanced",
    ]);
  });

  it("follows the Game Master rules and this world's settings in the opening", async () => {
    const provider = createFakeModelProvider();
    await create(request({}, { turnLength: "novel", consequences: "hardcore" }), provider).result;
    const narration = provider.calls.find((call) => call.task === "narration")!;
    expect(narration.system).toContain("second-person present tense");
    expect(narration.system).toContain("Never control the player's choices");
    expect(narration.system).toContain("Write 4 to 6 paragraphs");
    expect(narration.system).toContain("the player character can die");
  });

  it("passes guided romance branch-world context into world generation", async () => {
    const seedProvider = createFakeModelProvider();
    const sourceId = await create(
      request(
        { preset: "starlight_academy", title: "Lantern Court" },
        { storyMode: "relationship" },
      ),
      seedProvider,
    ).result;

    const provider = createFakeModelProvider();
    await create(
      request({
        branchWorld: {
          mode: "fork",
          sourceWorldId: sourceId,
          whatIf: "new_term",
          note: "frost on the chapel steps",
        },
      }),
      provider,
    ).result;
    const worldCall = provider.calls.find((call) => call.task === "world_bible")!;
    const user = worldCall.messages[0]!.content as string;
    expect(user).toContain("Branch world");
    expect(user).toContain("Lantern Court");
    expect(user).toContain("frost on the chapel");
  });

  it("mirrors partner library worlds when shared co-op requests it", async () => {
    vi.stubEnv("WAYFARER_PASSCODE", "primary-fake-pass");
    vi.stubEnv("WAYFARER_PARTNER_PASSCODE", "partner-fake-pass");
    vi.stubEnv("SESSION_SECRET", crypto.randomUUID() + crypto.randomUUID());

    const provider = createFakeModelProvider();
    const worldId = await create(
      request({
        title: "Twin Lanterns",
        sharedCoop: {
          mode: "partner_libraries",
          coPlayerName: "",
          coPlayerNote: "",
          handoffNote: "",
        },
      }),
      provider,
    ).result;

    const [primaryLib, partnerLib] = await Promise.all([
      loadLibrary("primary", connection.db),
      loadLibrary("partner", connection.db),
    ]);
    expect(primaryLib.worlds).toHaveLength(1);
    expect(primaryLib.worlds[0]!.id).toBe(worldId);
    expect(partnerLib.worlds).toHaveLength(1);
    expect(partnerLib.worlds[0]!.title).toBe("Twin Lanterns");
  });

  it("passes guided romance shared co-op into world generation", async () => {
    const provider = createFakeModelProvider();
    await create(
      request({
        sharedCoop: {
          mode: "pass_and_play",
          coPlayerName: "Rowan Vale",
          coPlayerNote: "rival across the frozen pond",
          handoffNote: "pass after choices appear",
        },
      }),
      provider,
    ).result;
    const worldCall = provider.calls.find((call) => call.task === "world_bible")!;
    const user = worldCall.messages[0]!.content as string;
    expect(user).toContain("Shared co-op");
    expect(user).toContain("Rowan Vale");
    expect(user).toContain("frozen pond");
  });

  it("passes guided romance cast and scope into world generation", async () => {
    const provider = createFakeModelProvider();
    await create(
      request({
        castScope: {
          castSize: "tight",
          pov: "dual_heartbeat",
          scope: "one_corner",
          note: "rival dorm across the frozen pond",
        },
      }),
      provider,
    ).result;
    const worldCall = provider.calls.find((call) => call.task === "world_bible")!;
    const user = worldCall.messages[0]!.content as string;
    expect(user).toContain("Cast & scope");
    expect(user).toContain("Tight cast");
    expect(user).toContain("frozen pond");
    expect(worldCall.system).toContain("2 to 3 people");
  });

  it("passes guided romance inspired-by tones into world generation", async () => {
    const provider = createFakeModelProvider();
    await create(
      request({
        inspiredBy: {
          tropes: ["fake_couple", "forced_proximity"],
          note: "lantern light on wet stone",
        },
      }),
      provider,
    ).result;
    const worldCall = provider.calls.find((call) => call.task === "world_bible")!;
    const user = worldCall.messages[0]!.content as string;
    expect(user).toContain("Inspired-by tones");
    expect(user).toContain("Fake couple");
    expect(user).toContain("lantern light");
  });

  it("includes romance settings and adult content rules in the Game Master prompt", async () => {
    const provider = createFakeModelProvider();
    await create(
      request(
        {},
        {
          heatLevel: "steamy",
          romancePacing: "slow_burn",
          loveInterestMode: "triangle",
        },
      ),
      provider,
    ).result;
    const narration = provider.calls.find((call) => call.task === "narration")!;
    expect(narration.system).toContain("Adults only");
    expect(narration.system).toContain("Content limits");
    expect(narration.system).toContain("Steamy");
    expect(narration.system).toContain("Slow burn");
    expect(narration.system).toContain("Love triangle");
    const worldCall = provider.calls.find((call) => call.task === "world_bible")!;
    expect(worldCall.system).toContain("Multi-romance cast");
  });

  it("keeps secrets out of the event stream, the client data and the opening prompts", async () => {
    const world = await worldWithMarkedSecrets();
    const provider = createFakeModelProvider({ world_bible: () => world });
    const input = request();
    const body = await new Response(streamCreation(create(input, provider))).text();
    const { worldId } = JSON.parse(body.trim().split("\n").at(-1)!) as { worldId: string };

    const { db } = connection;
    const saved = JSON.stringify(await db.query.worlds.findFirst({ with: { npcs: true } }));
    for (const marker of ["truth", "antagonist", "development", "clue", "fact"]) {
      expect(saved).toContain(`SECRET-${marker}`);
    }

    const drawer = await loadDrawerData(worldId, "primary", db);
    const sent = JSON.stringify([
      body,
      await loadLibrary("primary", db),
      await loadPlayData(worldId, "primary", db),
      drawer,
    ]);
    // Pre-seeded cast stays off the client until a played scene names them.
    expect(drawer!.npcs).toEqual([]);
    expect(sent).not.toMatch(/SECRET|hiddenPlot|worldBible|isSecret/);
    expect(drawer!.npcs.flatMap((npc) => npc.knownFacts)).not.toContain("SECRET-fact");

    const openingCalls = provider.calls.filter((call) => call.task !== "world_bible");
    expect(openingCalls).toHaveLength(2);
    expect(JSON.stringify(openingCalls)).toContain("You arrived on foot.");
    expect(JSON.stringify(openingCalls)).not.toContain("SECRET");
  });

  it("reports each stage, then the new world", async () => {
    const input = request();
    const events = await eventsOf(streamCreation(create(input, createFakeModelProvider())));
    expect(events.slice(0, -1)).toEqual([
      { type: "progress", stage: "world", title: null },
      { type: "progress", stage: "opening", title: input.title },
      { type: "progress", stage: "choices", title: input.title },
      { type: "progress", stage: "saving", title: input.title },
    ]);
    const [{ id }] = (await connection.db.select({ id: worlds.id }).from(worlds)) as [
      { id: string },
    ];
    expect(events.at(-1)).toEqual({ type: "world_created", worldId: id });
  });

  it("makes one world from a double tap and from a later retry", async () => {
    const input = request();
    const provider = createFakeModelProvider();
    const [first, second] = await Promise.all([
      create(input, provider).result,
      create(input, provider).result,
    ]);
    const retried = await create(input, provider).result;
    expect(second).toBe(first);
    expect(retried).toBe(first);
    expect(provider.calls).toHaveLength(3);
    expect(await worldCount()).toBe(1);
  });

  it("keeps one world when two servers generate the same request", async () => {
    const input = request();
    const generated = await generateWorld(input, createFakeModelProvider(), () => {}, undefined, {
      userId: "primary",
      db: connection.db,
    });
    const ids = await Promise.all([
      saveWorld(input, generated, connection.db, "primary"),
      saveWorld(input, generated, connection.db, "primary"),
    ]);
    expect(ids[0]).toBe(ids[1]);
    expect(await worldCount()).toBe(1);
  });

  it("finishes the world when the client disconnects", async () => {
    const job = create(request(), createFakeModelProvider());
    const reader = streamCreation(job).getReader();
    await reader.read();
    await reader.cancel();
    await job.result;
    expect(await worldCount()).toBe(1);
  });

  it("saves nothing when a model fails, and the same request then works", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    const input = request();
    const provider = createFakeModelProvider({
      scene_outcome: (_, callIndex) => {
        if (callIndex === 0) throw new ModelError("rate_limited", "429 for account 123");
        return {
          choices: ["Wait.", "Knock.", "Leave."].map((text) => ({
            text,
            isRisky: false,
            riskReason: "",
          })),
        };
      },
    });
    const events: CreateWorldEvent[] = await eventsOf(streamCreation(create(input, provider)));
    expect(events.at(-1)).toMatchObject({
      type: "creation_failed",
      error: { code: "model_rate_limited", retryable: true },
    });
    expect(JSON.stringify(events)).not.toContain("account 123");
    expect(await worldCount()).toBe(0);

    await create(input, provider).result;
    expect(await worldCount()).toBe(1);
  });

  it("rolls everything back when part of the save fails", async () => {
    const input = request();
    const generated = await generateWorld(input, createFakeModelProvider(), () => {}, undefined, {
      userId: "primary",
      db: connection.db,
    });
    const npc = generated.world.npcs[0]!;
    generated.world.npcs = [npc, { ...npc, name: npc.name.toUpperCase() }];
    await expect(saveWorld(input, generated, connection.db, "primary")).rejects.toThrow();
    expect(await worldCount()).toBe(0);
  });
});

describe("generateWorld", () => {
  let connection: DbConnection;

  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());

  const generate = (input: CreateWorldRequest, provider: FakeModelProvider) =>
    generateWorld(input, provider, () => {}, undefined, {
      userId: "primary",
      db: connection.db,
    });

  it("drops the hidden plot for an open sandbox and insists on one otherwise", async () => {
    const world = await worldWithMarkedSecrets();
    const sandbox = await generate(
      request({}, { structure: "open_sandbox" }),
      createFakeModelProvider({ world_bible: () => world }),
    );
    expect(sandbox.world.bible.hiddenPlot).toBeNull();

    const plotless = { ...world, bible: { ...world.bible, hiddenPlot: null } };
    for (const structure of ["sandbox_with_plot", "focused_questline"] as const) {
      const provider = createFakeModelProvider({ world_bible: () => plotless });
      await expect(generate(request({}, { structure }), provider)).rejects.toMatchObject({
        code: "invalid_output",
      });
      expect(provider.calls).toHaveLength(2);
    }
  });

  it("keeps the first of two entries whose names differ only in case", async () => {
    const world = await worldWithMarkedSecrets();
    const npc = world.npcs[0]!;
    const provider = createFakeModelProvider({
      world_bible: () => ({ ...world, npcs: [npc, { ...npc, name: npc.name.toUpperCase() }] }),
    });
    expect((await generate(request(), provider)).world.npcs.map(({ name }) => name)).toEqual([
      npc.name,
    ]);
  });

  it("asks scene_outcome for forward-looking choices only", async () => {
    const provider = createFakeModelProvider();
    await generate(request(), provider);
    const choicesCall = provider.calls.find((call) => call.task === "scene_outcome")!;
    expect(choicesCall.messages[0]!.content).toContain("forward-looking");
  });

  it("strips lettered choice lists from opening narration before scene choices", async () => {
    const provider = createFakeModelProvider({
      narration: () =>
        "You reach the sunny courtyard.\n\nA) Wave at Rae.\nB) Hide behind the hedge.\nC) Call out.\nD) Run.",
    });
    const result = await generate(request({ preset: "qa_anime_courtyard" }), provider);
    expect(result.opening.narrativeText).toBe("You reach the sunny courtyard.");
    const choicesCall = provider.calls.find((call) => call.task === "scene_outcome")!;
    expect(choicesCall.messages[0]!.content).not.toContain("A) Wave");
  });

  it.each([
    [
      "two choices",
      {
        scene_outcome: () => ({
          choices: [
            { text: "Go.", isRisky: false, riskReason: "" },
            { text: "Stay.", isRisky: false, riskReason: "" },
          ],
        }),
      },
    ],
    ["an empty scene", { narration: () => "  \n" }],
  ])("refuses %s", async (_label, responders) => {
    await expect(generate(request(), createFakeModelProvider(responders))).rejects.toMatchObject({
      code: "invalid_output",
    });
  });
});
