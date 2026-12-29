import { describe, expect, it } from "vitest";
import type { ModelRouting, ModelTask } from "../provider";
import { chooseModelSlot, chooseReasoning, type ModelSlot } from "./slots";

const STOPS = ["saver", "balanced", "rich", "max"] as const;

type Hints = Omit<ModelRouting, "usageStop">;
type Row = [
  task: ModelTask,
  hints: Hints,
  saver: ModelSlot,
  balanced: ModelSlot,
  rich: ModelSlot,
  max: ModelSlot,
];

const EVERY_HINT: Hints = { deepScene: true, sceneKind: "dialogue", isPivotal: true };

const TABLE: Row[] = [
  ["world_bible", {}, "world", "world", "world", "world"],
  ["action_check", {}, "fast", "fast", "fast", "fast"],
  ["scene_outcome", {}, "fast", "fast", "fast", "fast"],
  ["summary", {}, "fast", "fast", "fast", "fast"],
  ["library_teaser", {}, "fast", "fast", "fast", "fast"],
  ["play_recap", {}, "fast", "fast", "fast", "fast"],
  ["custom_trait", {}, "fast", "fast", "fast", "fast"],
  ["tone_preview", {}, "fast", "fast", "fast", "fast"],
  ["premise_preview", {}, "fast", "fast", "fast", "fast"],
  ["premise_polish", {}, "fast", "fast", "fast", "fast"],
  ["world_bible", EVERY_HINT, "world", "world", "world", "world"],
  ["action_check", EVERY_HINT, "fast", "fast", "fast", "fast"],
  ["scene_outcome", EVERY_HINT, "fast", "fast", "fast", "fast"],
  ["summary", EVERY_HINT, "fast", "fast", "fast", "fast"],
  ["library_teaser", EVERY_HINT, "fast", "fast", "fast", "fast"],
  ["narration", {}, "fast", "world", "world", "dialogue"],
  ["narration", { sceneKind: "exploration" }, "fast", "world", "world", "dialogue"],
  ["narration", { sceneKind: "action" }, "fast", "world", "world", "dialogue"],
  ["narration", { sceneKind: "dialogue" }, "fast", "world", "dialogue", "dialogue"],
  ["narration", { isPivotal: true }, "fast", "dialogue", "dialogue", "dialogue"],
  ["narration", { deepScene: true }, "dialogue", "dialogue", "dialogue", "dialogue"],
];

describe("chooseModelSlot", () => {
  it.each(TABLE)("%s with %o: %s, %s, %s, %s", (task, hints, ...expected) => {
    expect(STOPS.map((usageStop) => chooseModelSlot(task, { usageStop, ...hints }))).toEqual(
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
