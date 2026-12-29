import { describe, expect, it } from "vitest";
import { actionCheckSchema, generatedWorldSchema, sceneOutcomeSchema } from "@/contracts/server";
import { getModelProvider, ModelError, type ModelRequest, type ModelTask } from ".";
import { createFakeModelProvider, FAKE_MODEL_ID } from "./fake";

const request = (task: ModelTask, content = "Look around", signal?: AbortSignal): ModelRequest => ({
  task,
  routing: { usageStop: "balanced" },
  system: "You are the Game Master.",
  messages: [{ role: "user", content }],
  signal,
});

describe("fake model provider", () => {
  it.each([
    ["world_bible", generatedWorldSchema],
    ["action_check", actionCheckSchema],
    ["scene_outcome", sceneOutcomeSchema],
  ] as const)("gives a valid, repeatable %s", async (task, schema) => {
    const ask = () => createFakeModelProvider().generateObject({ ...request(task), schema });
    const first = await ask();
    expect(first.modelId).toBe(FAKE_MODEL_ID);
    expect(await ask()).toEqual(first);
  });

  it("asks for a roll only on risky actions", async () => {
    const provider = createFakeModelProvider();
    const check = async (content: string) =>
      (
        await provider.generateObject({
          ...request("action_check", content),
          schema: actionCheckSchema,
        })
      ).object.roll;
    expect(await check("Look around the room")).toBeNull();
    expect(await check("Sneak past the guard")).toMatchObject({ dc: 13 });
  });

  it("gives an item only when the player picks something up", async () => {
    const gained = async (content: string) =>
      (
        await createFakeModelProvider().generateObject({
          ...request("scene_outcome", content),
          schema: sceneOutcomeSchema,
        })
      ).object.stateDiff.itemsGained;
    expect(await gained("Player action: Look around")).toEqual([]);
    expect(await gained("Player action: Pick up the coin")).toMatchObject([{ name: "Bent Coin" }]);
  });

  it("streams deltas that add up to the final text", async () => {
    const events = await Array.fromAsync(
      createFakeModelProvider().streamText(request("narration")),
    );
    const done = events.at(-1);
    const streamed = events.map((event) => (event.type === "delta" ? event.text : "")).join("");
    expect(done).toMatchObject({ type: "done", text: streamed });
    expect(events.length).toBeGreaterThan(10);
  });

  it("retries malformed output once", async () => {
    const valid = { roll: null, sceneKind: "action", isPivotal: false };
    const recovers = createFakeModelProvider({ action_check: (_, i) => (i === 0 ? {} : valid) });
    const ask = { ...request("action_check"), schema: actionCheckSchema };
    expect((await recovers.generateObject(ask)).object).toEqual(valid);
    expect(recovers.calls).toHaveLength(2);

    const broken = createFakeModelProvider({ action_check: () => ({}) });
    await expect(broken.generateObject(ask)).rejects.toMatchObject({ code: "invalid_output" });
  });

  it("can simulate failures and respects abort", async () => {
    const limited = createFakeModelProvider({
      summary: () => {
        throw new ModelError("rate_limited", "429");
      },
    });
    await expect(limited.generateText(request("summary"))).rejects.toMatchObject({
      code: "rate_limited",
    });
    await expect(
      createFakeModelProvider().generateText(request("summary", "", AbortSignal.abort())),
    ).rejects.toMatchObject({ code: "aborted" });
  });
});

describe("getModelProvider", () => {
  it("never falls back to the fake in production", () => {
    expect(() => getModelProvider({ NODE_ENV: "production" })).toThrow(ModelError);
    expect(getModelProvider({ NODE_ENV: "production", MODEL_PROVIDER: "fake" })).toBeDefined();
    expect(getModelProvider({ NODE_ENV: "development" })).toBeDefined();
  });
});
