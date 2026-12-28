import { describe, expect, it } from "vitest";
import { sceneSchema } from "@/contracts";
import { stateDiffSchema, worldBibleSchema, worldSnapshotSchema } from "@/contracts/server";
import { toScene } from "@/server/world-data/views";
import { pellsLanding } from "./pells-landing";

const { world, npcs, inventory, factions, scenes } = pellsLanding;

describe("Pell's Landing fixture", () => {
  it("matches the contracts", () => {
    worldBibleSchema.parse(world.worldBible);
    for (const scene of scenes) {
      sceneSchema.parse(toScene(scene));
      stateDiffSchema.parse(scene.stateDiff);
      if (scene.stateBefore) worldSnapshotSchema.parse(scene.stateBefore);
    }
  });

  it("numbers turns from the opening scene", () => {
    expect(scenes.map((scene) => scene.turnNumber)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(world.turnCount).toBe(5);
  });

  it("has each turn's diff explain the change to the next state", () => {
    const finalState = { world, npcs, inventory, factions };
    for (const [index, scene] of scenes.entries()) {
      const before = scene.stateBefore;
      if (!before) continue;
      const after = scenes[index + 1]?.stateBefore ?? finalState;
      const diff = scene.stateDiff;

      expect(before.world.turnCount).toBe(scene.turnNumber - 1);
      expect(after.world.currentLocation).toBe(diff.location ?? before.world.currentLocation);

      const npcScores = new Map(before.npcs.map((npc) => [npc.name, npc.relationshipScore]));
      for (const npc of diff.npcsAdded) npcScores.set(npc.name, npc.relationshipScore);
      for (const npc of diff.npcsUpdated) {
        npcScores.set(npc.name, npcScores.get(npc.name)! + npc.relationshipDelta);
      }
      expect(new Map(after.npcs.map((npc) => [npc.name, npc.relationshipScore]))).toEqual(
        npcScores,
      );

      const quantities = new Map(before.inventory.map((item) => [item.name, item.quantity]));
      for (const item of diff.itemsGained) {
        quantities.set(item.name, (quantities.get(item.name) ?? 0) + item.quantity);
      }
      for (const item of diff.itemsLost) {
        quantities.set(item.name, quantities.get(item.name)! - item.quantity);
      }
      expect(new Map(after.inventory.map((item) => [item.name, item.quantity]))).toEqual(
        quantities,
      );

      const standings = new Map(before.factions.map((faction) => [faction.name, faction.score]));
      for (const faction of diff.factionsUpdated) {
        standings.set(faction.name, standings.get(faction.name)! + faction.scoreDelta);
      }
      expect(new Map(after.factions.map((faction) => [faction.name, faction.score]))).toEqual(
        standings,
      );
    }
  });
});
