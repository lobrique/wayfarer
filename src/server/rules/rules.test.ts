import { describe, expect, it } from "vitest";
import { DIFFICULTY_CLASSES, rngFrequencySchema, rollResultSchema } from "@/contracts";
import type { ActionCheck } from "@/contracts/server";
import { pellsLanding } from "@/fixtures/pells-landing";
import { gateRoll, modifierSources, rollForAction, type RollState } from ".";
import { outcomeTier, rollD20 } from "./dice";
import { rollModifiers, type RollRequest } from "./modifiers";

const roll = (overrides: Partial<RollRequest> = {}): RollRequest => ({
  attempt: "Slip past the watchman",
  dc: 13,
  isKeyMoment: true,
  rollTag: "stealth",
  traits: [],
  item: null,
  npc: null,
  faction: null,
  ...overrides,
});

const check = (request: RollRequest | null): ActionCheck => ({
  roll: request,
  sceneKind: "action",
  isPivotal: false,
});

const state: RollState = {
  character: {
    traits: [
      { name: "Observant", type: "strength", rollTags: ["perception"], modifier: 2 },
      { name: "Silver-Tongued", type: "strength", rollTags: ["persuasion"], modifier: 2 },
    ],
  },
  inventory: [
    { name: "Brass Key", isKeyItem: true },
    { name: "Hooded Lamp", isKeyItem: false },
  ],
  npcs: [
    { name: "Mara Pell", relationshipScore: 3, isActive: true },
    { name: "Aldous Venn", relationshipScore: -4, isActive: true },
    { name: "Dunstan Orr", relationshipScore: 0, isActive: true },
    { name: "Tam Pell", relationshipScore: 5, isActive: false },
  ],
  factions: [
    { name: "Docks", score: 1 },
    { name: "River Toll Office", score: -2 },
    { name: "Harvest Court", score: 0 },
  ],
};

describe("rollD20", () => {
  it("reaches every face and nothing else", () => {
    const faces = new Set(Array.from({ length: 5000 }, rollD20));
    expect([...faces].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });
});

describe("outcomeTier", () => {
  it.each(Object.values(DIFFICULTY_CLASSES))("splits DC %i at DC - 3 and DC", (dc) => {
    const tier = (total: number) => outcomeTier(10, total, dc);
    expect(tier(dc - 4)).toBe("clean_failure");
    expect(tier(dc - 3)).toBe("mixed_success");
    expect(tier(dc - 1)).toBe("mixed_success");
    expect(tier(dc)).toBe("clean_success");
  });

  it("checks natural 1 and natural 20 before the total", () => {
    expect(outcomeTier(1, 10, 10)).toBe("critical_failure");
    expect(outcomeTier(20, 18, 19)).toBe("critical_success");
    expect(outcomeTier(2, 2, 10)).toBe("clean_failure");
    expect(outcomeTier(19, 19, 19)).toBe("clean_success");
  });
});

describe("gateRoll", () => {
  const keyMoment = roll();
  const minor = roll({ isKeyMoment: false });

  it.each([
    ["off", keyMoment, null],
    ["off", minor, null],
    ["key_moments", keyMoment, keyMoment],
    ["key_moments", minor, null],
    ["frequent", keyMoment, keyMoment],
    ["frequent", minor, minor],
  ] as const)("%s, case %#", (frequency, request, expected) => {
    expect(gateRoll(check(request), frequency)).toBe(expected);
  });

  it.each(rngFrequencySchema.options)("never rolls a mundane action on %s", (frequency) => {
    expect(gateRoll(check(null), frequency)).toBeNull();
  });
});

describe("rollModifiers", () => {
  it("applies cited traits for the roll tag, key items and reputation", () => {
    const cited = roll({
      rollTag: "persuasion",
      traits: [" silver-tongued "],
      item: "BRASS KEY",
      npc: "mara pell",
      faction: "river toll office",
    });
    expect(rollModifiers(cited, state)).toEqual([
      { source: "trait", label: "Silver-Tongued", value: 2 },
      { source: "item", label: "Brass Key", value: 2 },
      { source: "npc", label: "Mara Pell", value: 1 },
      { source: "faction", label: "River Toll Office", value: -1 },
    ]);
  });

  it("applies a penalty for a hostile NPC and a bonus for a friendly faction", () => {
    expect(
      rollModifiers(roll({ npc: "Aldous Venn", faction: "Docks", rollTag: "force" }), state),
    ).toEqual([
      { source: "npc", label: "Aldous Venn", value: -1 },
      { source: "faction", label: "Docks", value: 1 },
    ]);
  });

  it.each([
    ["a trait the player lacks", { traits: ["Invincible"], rollTag: "force" as const }],
    ["a trait on the wrong tag", { traits: ["Observant"], rollTag: "persuasion" as const }],
    ["an item the player does not carry", { item: "Vorpal Sword" }],
    ["an item that is not a key item", { item: "Hooded Lamp" }],
    ["an unknown NPC", { npc: "The King" }],
    ["an NPC who has left the story", { npc: "Tam Pell" }],
    ["a neutral NPC", { npc: "Dunstan Orr" }],
    ["an unknown faction", { faction: "The Moon" }],
    ["a neutral faction", { faction: "Harvest Court" }],
  ])("ignores %s", (_, cited) => {
    expect(rollModifiers(roll(cited), state)).toEqual([]);
  });

  it("offers the classifier trait names and roll tags", () => {
    expect(modifierSources(state)).toEqual({
      traits: [
        { name: "Observant", rollTags: ["perception"] },
        { name: "Silver-Tongued", rollTags: ["persuasion"] },
      ],
      items: ["Brass Key"],
      npcs: ["Mara Pell", "Aldous Venn", "Dunstan Orr"],
      factions: ["Docks", "River Toll Office", "Harvest Court"],
    });
  });
});

describe("rollForAction", () => {
  const world = { rngFrequency: "frequent" as const, state };

  it("builds a result the contract accepts", () => {
    const result = rollForAction(
      check(roll({ traits: ["Observant"], rollTag: "perception", dc: 16 })),
      world,
      () => 14,
    );
    expect(rollResultSchema.parse(result)).toEqual({
      attempt: "Slip past the watchman",
      d20: 14,
      modifiers: [{ source: "trait", label: "Observant", value: 2 }],
      total: 16,
      dc: 16,
      tier: "clean_success",
    });
  });

  it("keeps a natural 1 a critical failure when modifiers would clear the DC", () => {
    const cited = roll({
      traits: ["Observant"],
      rollTag: "perception",
      item: "Brass Key",
      npc: "Mara Pell",
      faction: "Docks",
    });
    expect(rollForAction(check({ ...cited, dc: 10 }), world, () => 1)).toMatchObject({
      total: 7,
      tier: "critical_failure",
    });
  });

  it("does not touch the die when there is no roll", () => {
    const noDie = () => {
      throw new Error("rolled");
    };
    expect(rollForAction(check(roll()), { ...world, rngFrequency: "off" }, noDie)).toBeNull();
    expect(rollForAction(check(null), world, noDie)).toBeNull();
  });

  it("accepts database rows as state", () => {
    const { characterTraits, inventory, npcs, factions } = pellsLanding;
    const traits = characterTraits.map((trait) => ({
      name: trait.name,
      type: trait.type,
      rollTags: trait.rollTags,
      modifier: trait.modifier,
    }));
    const result = rollForAction(
      check(roll({ item: "Brass Key", npc: "Mara Pell", rollTag: "stealth" })),
      { rngFrequency: "key_moments", state: { character: { traits }, inventory, npcs, factions } },
      () => 10,
    );
    expect(result).toMatchObject({ total: 13, tier: "clean_success" });
  });
});
