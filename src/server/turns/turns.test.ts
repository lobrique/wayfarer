import { desc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { turnRequestSchema, readJsonLines, type TurnEvent, type TurnRequest } from "@/contracts";
import { turnEventSchema } from "@/contracts/turn";
import { emptyStateDiff } from "@/contracts/server";
import type { DbConnection } from "@/db/client";
import { npcs, scenes, worlds } from "@/db/schema";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { createFakeModelProvider } from "@/server/model/fake";
import { HARDCORE_DEATH_REASON } from "@/server/rules/consequences";
import { updateStory } from "@/server/settings/update-world";
import { createTestDb } from "@/test/db";
import { loadTurnContext } from "./load";
import { runTurn } from "./run-turn";
import { buildStateBefore, saveTurn } from "./save-turn";
import { streamTurn } from "./start-turn";
import { undoTurn } from "./undo";

let connection: DbConnection;
const worldId = pellsLanding.world.id;
const savedStory = pellsLanding.world.rollingSummary;

vi.mock("@/db/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/client")>()),
  getDb: async () => connection.db,
}));

const turnRequest = (turnNumber: number): TurnRequest =>
  turnRequestSchema.parse({
    requestId: crypto.randomUUID(),
    turnNumber,
    action: { kind: "choice", choiceId: "1" },
    deepScene: false,
  });

async function savedWorld() {
  return connection.db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
}

describe("placeholder story endings", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("does not end the world when the model sends a placeholder reason", async () => {
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );

    const { world } = await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Press on.",
        roll: null,
        narrativeText: "You continue.",
        choices: [{ id: "1", text: "Rest.", isRisky: false }],
        stateDiff: { ...emptyStateDiff(), ending: { reason: "n/a" } },
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: null,
        summaryChanged: false,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "You continue.",
        npcsInScene: [],
      },
      connection.db,
    );

    expect(world.ending).toBeNull();
    expect((await savedWorld())?.endedAt).toBeNull();
    expect((await savedWorld())?.endedReason).toBeNull();
  });
});

describe("turn save and story edits", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("does not overwrite a manual story save when a summary turn commits", async () => {
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );

    await updateStory(
      worldId,
      "primary",
      { storySoFar: "Player edition.", baseStorySoFar: savedStory },
      connection.db,
    );

    await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Wait for answers.",
        roll: null,
        narrativeText: "You wait.",
        choices: [{ id: "1", text: "Leave.", isRisky: false }],
        stateDiff: emptyStateDiff(),
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: "Model compressed summary.",
        summaryChanged: true,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "You wait.",
        npcsInScene: [],
      },
      connection.db,
    );

    const world = await savedWorld();
    expect(world?.rollingSummary).toBe("Player edition.");
    expect(world?.turnCount).toBe(6);
    const scene = await connection.db.query.scenes.findFirst({
      where: eq(scenes.turnNumber, 6),
    });
    expect(scene?.narrativeText).toBe("You wait.");
    expect(scene?.stateDiff.rollingSummaryWritten).toBeUndefined();
  });

  it("still saves scene and state when the summary is skipped", async () => {
    const before = await connection.db.$count(scenes);
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );

    await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Look around.",
        roll: null,
        narrativeText: "You look.",
        choices: [{ id: "1", text: "Go.", isRisky: false }],
        stateDiff: { ...emptyStateDiff(), location: "The Upper Sluice" },
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: "New model summary.",
        summaryChanged: true,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "You look.",
        npcsInScene: [],
      },
      connection.db,
    );

    expect(await connection.db.$count(scenes)).toBe(before + 1);
    expect((await savedWorld())?.currentLocation).toBe("The Upper Sluice");
  });

  it("saves NPC updates when the model sends a colliding or garbage rename", async () => {
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );
    const dunstan = ctx.npcs.find((npc) => npc.name === "Dunstan Orr");
    expect(dunstan).toBeDefined();

    await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Press Dunstan.",
        roll: null,
        narrativeText: "He flinches but talks.",
        choices: [{ id: "1", text: "Listen.", isRisky: false }],
        stateDiff: {
          ...emptyStateDiff(),
          npcsUpdated: [
            {
              name: "Dunstan Orr",
              newName: "same",
              relationshipDelta: 1,
              relationshipLabel: "Wary",
              lastInteraction: "Answered under pressure.",
              factsLearned: [],
              isActive: null,
            },
            {
              name: "Dunstan Orr",
              newName: "Mara Pell",
              relationshipDelta: 0,
              relationshipLabel: null,
              lastInteraction: null,
              factsLearned: [],
              isActive: null,
            },
          ],
        },
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: null,
        summaryChanged: false,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "He flinches but talks.",
        npcsInScene: ["Dunstan Orr"],
      },
      connection.db,
    );

    const row = await connection.db.query.npcs.findFirst({ where: eq(npcs.id, dunstan!.id) });
    expect(row?.name).toBe("Dunstan Orr");
    expect(row?.relationshipScore).toBe(dunstan!.relationshipScore + 1);
    expect(row?.relationshipLabel).toBe("Wary");
  });
});

describe("undo and story edits", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  async function saveSummaryTurn() {
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );
    const modelSummary = "Compressed by the model.";
    await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Take the path upstream.",
        roll: null,
        narrativeText: "You climb.",
        choices: [{ id: "1", text: "Rest.", isRisky: false }],
        stateDiff: emptyStateDiff(),
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: modelSummary,
        summaryChanged: true,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "You climb.",
        npcsInScene: [],
      },
      connection.db,
    );
    return { modelSummary, stateBefore };
  }

  it("keeps a manual story edit when undoing a turn that wrote the summary", async () => {
    const { modelSummary } = await saveSummaryTurn();
    expect((await savedWorld())?.rollingSummary).toBe(modelSummary);

    await updateStory(
      worldId,
      "primary",
      { storySoFar: "Player notes after the turn.", baseStorySoFar: modelSummary },
      connection.db,
    );

    const result = await undoTurn(worldId, "primary", 6, connection.db);
    expect(result.world.turnCount).toBe(5);
    expect((await savedWorld())?.rollingSummary).toBe("Player notes after the turn.");
  });

  it("restores the summary from state_before when undoing and nothing edited it since", async () => {
    const { modelSummary } = await saveSummaryTurn();
    expect((await savedWorld())?.rollingSummary).toBe(modelSummary);

    const result = await undoTurn(worldId, "primary", 6, connection.db);
    expect(result.world.turnCount).toBe(5);
    expect((await savedWorld())?.rollingSummary).toBe(savedStory);
  });

  it("keeps a manual story edit when undoing a turn that did not write the summary", async () => {
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );
    await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Wait.",
        roll: null,
        narrativeText: "You wait.",
        choices: [{ id: "1", text: "Leave.", isRisky: false }],
        stateDiff: emptyStateDiff(),
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: null,
        summaryChanged: false,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "You wait.",
        npcsInScene: [],
      },
      connection.db,
    );

    await updateStory(
      worldId,
      "primary",
      { storySoFar: "My chronicle.", baseStorySoFar: savedStory },
      connection.db,
    );
    await undoTurn(worldId, "primary", 6, connection.db);
    expect((await savedWorld())?.rollingSummary).toBe("My chronicle.");
  });
});

describe("npc in_scene sync", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("clears and sets in_scene from npcsInScene each saved turn", async () => {
    const ctx = await loadTurnContext(worldId, "primary", connection.db);
    const stateBefore = buildStateBefore(
      ctx.world,
      ctx.character,
      ctx.npcs,
      ctx.inventory,
      ctx.factions,
    );
    await saveTurn(
      {
        worldId,
        characterId: ctx.character.id,
        requestId: crypto.randomUUID(),
        turnNumber: 6,
        userAction: "Wave to Mara.",
        roll: null,
        narrativeText: "Mara Pell nods from the dock.",
        choices: [{ id: "1", text: "Wait.", isRisky: false }],
        stateDiff: emptyStateDiff(),
        stateBefore,
        modelUsed: "fake",
        rollingSummaryAtStart: savedStory,
        rollingSummaryNext: null,
        summaryChanged: false,
        fortunePointsAfter: ctx.character.fortunePoints,
        lastTeaser: "Mara nods.",
        npcsInScene: ["Mara Pell"],
      },
      connection.db,
    );

    const rows = await connection.db.query.npcs.findMany({ where: eq(npcs.worldId, worldId) });
    const mara = rows.find((row) => row.name === "Mara Pell");
    const dunstan = rows.find((row) => row.name === "Dunstan Orr");
    expect(mara?.inScene).toBe(true);
    expect(dunstan?.inScene).toBe(false);
  });
});

describe("runTurn", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("plays one turn end to end with the fake provider", async () => {
    const events: TurnEvent[] = [];
    await runTurn(worldId, "primary", turnRequest(6), (event) => events.push(event), undefined, {
      db: connection.db,
      provider: createFakeModelProvider(),
    });
    const types = events.map((event) => event.type);
    expect(types).toContain("turn_started");
    expect(types).toContain("turn_completed");
    expect((await savedWorld())?.turnCount).toBe(6);
    const world = await savedWorld();
    expect(world?.lastTeaser.length).toBeGreaterThan(0);
  });

  it("emits roll before narration when tap to roll is enabled", async () => {
    await connection.db
      .update(worlds)
      .set({ tapToRoll: true, rngFrequency: "frequent" })
      .where(eq(worlds.id, worldId));

    const request = turnRequestSchema.parse({
      ...turnRequest(6),
      action: { kind: "freeform", text: "Sneak past the guard quietly." },
    });
    const events: TurnEvent[] = [];
    await runTurn(worldId, "primary", request, (event) => events.push(event), undefined, {
      db: connection.db,
      provider: createFakeModelProvider(),
      rollDie: () => 9,
    });

    const rollIndex = events.findIndex((event) => event.type === "roll");
    const narrationIndex = events.findIndex((event) => event.type === "narration_delta");
    expect(rollIndex).toBeGreaterThanOrEqual(0);
    expect(narrationIndex).toBeGreaterThan(rollIndex);
    const rollEvent = events[rollIndex];
    expect(rollEvent?.type).toBe("roll");
    if (rollEvent?.type === "roll") expect(rollEvent.roll.d20).toBe(9);
  });

  it("drops choices that repeat the player action or closing narration", async () => {
    const provider = createFakeModelProvider({
      narration: () =>
        "You step toward Akira.\n\nYou ask Akira what's going on. She folds her arms.",
      scene_outcome: () => ({
        npcsInScene: [],
        choices: [
          { text: "Ask Akira what's going on", isRisky: false, riskReason: "" },
          { text: "Scan the room for an exit", isRisky: false, riskReason: "" },
          { text: "Offer to make tea", isRisky: false, riskReason: "" },
        ],
        stateDiff: emptyStateDiff(),
      }),
    });
    const request = turnRequestSchema.parse({
      requestId: crypto.randomUUID(),
      turnNumber: 6,
      action: { kind: "freeform", text: "Ask Akira what's going on" },
      deepScene: false,
    });
    await runTurn(worldId, "primary", request, () => {}, undefined, {
      db: connection.db,
      provider,
    });
    const scene = await connection.db.query.scenes.findFirst({
      where: eq(scenes.worldId, worldId),
      orderBy: [desc(scenes.turnNumber)],
    });
    expect(scene?.choices.map((choice) => choice.text)).toEqual([
      "Scan the room for an exit",
      "Offer to make tea",
    ]);
    const outcomeCall = provider.calls.find((call) => call.task === "scene_outcome")!;
    expect(outcomeCall.messages[0]!.content).toContain("forward-looking");
  });

  it("returns the same scene for a repeated request id", async () => {
    const request = turnRequest(6);
    const provider = createFakeModelProvider();
    await runTurn(worldId, "primary", request, () => {}, undefined, {
      db: connection.db,
      provider,
    });
    const countAfterFirst = await connection.db.$count(scenes);
    const events: unknown[] = [];
    await runTurn(worldId, "primary", request, (event) => events.push(event), undefined, {
      db: connection.db,
      provider,
    });
    expect(await connection.db.$count(scenes)).toBe(countAfterFirst);
    expect(events.at(-1)).toMatchObject({ type: "turn_completed" });
  });
});

describe("consequence enforcement", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("ends Hardcore worlds only after warning, risky play, and a failed roll", async () => {
    await connection.db
      .update(worlds)
      .set({ consequences: "hardcore" })
      .where(eq(worlds.id, worldId));
    const request = turnRequestSchema.parse({
      requestId: crypto.randomUUID(),
      turnNumber: 6,
      action: { kind: "choice", choiceId: "1" },
      deepScene: false,
    });
    const provider = createFakeModelProvider({
      action_check: () => ({
        roll: {
          attempt: "Bluff the crossbow guard",
          dc: 13,
          isKeyMoment: true,
          rollTag: "persuasion",
          traits: [],
          item: null,
          npc: null,
          faction: null,
        },
        sceneKind: "action",
        isPivotal: false,
      }),
      scene_outcome: () => ({
        choices: [],
        stateDiff: { ...emptyStateDiff(), ending: { reason: "The model tried to end it." } },
      }),
    });
    await runTurn(worldId, "primary", request, () => {}, undefined, {
      db: connection.db,
      provider,
      rollDie: () => 3,
    });
    expect((await savedWorld())?.endedReason).toBe(HARDCORE_DEATH_REASON);
  });

  it("refuses undo in Hardcore", async () => {
    await connection.db
      .update(worlds)
      .set({ consequences: "hardcore" })
      .where(eq(worlds.id, worldId));
    await expect(undoTurn(worldId, "primary", 5, connection.db)).rejects.toMatchObject({
      code: "invalid_request",
    });
  });

  it("allows one Realistic rewind per committed turn", async () => {
    await undoTurn(worldId, "primary", 5, connection.db);
    await expect(undoTurn(worldId, "primary", 4, connection.db)).rejects.toMatchObject({
      code: "invalid_request",
    });
  });

  it("rewinds to an earlier turn when consequences are Forgiving", async () => {
    await connection.db
      .update(worlds)
      .set({ consequences: "forgiving" })
      .where(eq(worlds.id, worldId));
    await undoTurn(worldId, "primary", 3, connection.db);
    expect((await savedWorld())?.turnCount).toBe(3);
  });
});

describe("library isolation", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("treats another user's world as missing", async () => {
    await expect(loadTurnContext(worldId, "partner", connection.db)).rejects.toMatchObject({
      code: "not_found",
    });
    await expect(undoTurn(worldId, "partner", 5, connection.db)).rejects.toMatchObject({
      code: "not_found",
    });
  });
});

describe("streamTurn", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("streams valid turn events", async () => {
    const stream = streamTurn(worldId, "primary", turnRequest(6), {
      db: connection.db,
      provider: createFakeModelProvider(),
    });
    const events = await Array.fromAsync(readJsonLines(stream, turnEventSchema));
    expect(events.at(-1)?.type).toBe("turn_completed");
  });
});
