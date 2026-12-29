import { describe, expect, it } from "vitest";
import type { ModelRouting, ModelTask } from "../provider";
import { chooseModelSlot, chooseReasoning, type ModelSlot } from "./slots";

const TIERS = [1, 2, 3] as const;

type Hints = Omit<ModelRouting, "usageTier">;
type Row = [task: ModelTask, hints: Hints, eco: ModelSlot, balanced: ModelSlot, rich: ModelSlot];

const EVERY_HINT: Hints = { deepScene: true, sceneKind: "dialogue", isPivotal: true };

const TABLE: Row[] = [
  ["world_bible", {}, "world", "world", "world"],
  ["action_check", {}, "fast", "fast", "fast"],
  ["scene_outcome", {}, "fast", "fast", "fast"],
  ["summary", {}, "fast", "fast", "fast"],
  ["custom_trait", {}, "fast", "fast", "fast"],
  ["tone_preview", {}, "fast", "fast", "fast"],
  ["world_bible", EVERY_HINT, "world", "world", "world"],
  ["action_check", EVERY_HINT, "fast", "fast", "fast"],
  ["scene_outcome", EVERY_HINT, "fast", "fast", "fast"],
  ["summary", EVERY_HINT, "fast", "fast", "fast"],
  ["narration", {}, "fast", "world", "world"],
  ["narration", { sceneKind: "exploration" }, "fast", "world", "world"],
  ["narration", { sceneKind: "action" }, "fast", "world", "world"],
  ["narration", { sceneKind: "dialogue" }, "fast", "world", "dialogue"],
  ["narration", { isPivotal: true }, "fast", "dialogue", "dialogue"],
  ["narration", { deepScene: true }, "dialogue", "dialogue", "dialogue"],
];

describe("chooseModelSlot", () => {
  it.each(TABLE)("%s with %o: %s, %s, %s", (task, hints, ...expected) => {
    expect(TIERS.map((usageTier) => chooseModelSlot(task, { usageTier, ...hints }))).toEqual(
      expected,
    );
  });
});

describe("chooseReasoning", () => {
  it("thinks longer only for the World Bible and the dialogue model", () => {
    expect(chooseReasoning("world_bible", "world")).toBe("medium");
    expect(chooseReasoning("narration", "dialogue")).toBe("medium");
    expect(chooseReasoning("narration", "world")).toBe("low");
    expect(chooseReasoning("action_check", "fast")).toBe("low");
  });
});
