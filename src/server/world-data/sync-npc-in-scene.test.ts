import { describe, expect, it } from "vitest";
import { npcNamesMentionedInText } from "./sync-npc-in-scene";

describe("npcNamesMentionedInText", () => {
  it("finds npc names case-insensitively", () => {
    const names = npcNamesMentionedInText(`Mara Pell waits by the stove.`, [
      { name: "Mara Pell" },
      { name: "Dunstan Orr" },
    ]);
    expect(names).toEqual(["Mara Pell"]);
  });
});
