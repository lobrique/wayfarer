import { describe, expect, it } from "vitest";
import { emptyStateDiff } from "@/contracts/server";
import {
  buildNpcPlayerKnowledge,
  buildPlayerKnownNpcNames,
  isRelationshipSpoilerFact,
  playerVisibleKnownFactTexts,
} from "./npc-player-known-facts";

describe("npc player-known facts", () => {
  it("detects relationship spoilers", () => {
    expect(isRelationshipSpoilerFact("She has a quiet crush on the player.")).toBe(true);
    expect(isRelationshipSpoilerFact("You are a surveyor.")).toBe(false);
  });

  it("hides seeded romance facts until learned or narrated", () => {
    const facts = [
      { text: "You are a surveyor and can read a waterline.", isSecret: false },
      { text: "Secretly has a crush on the protagonist since spring term.", isSecret: false },
    ];
    const hidden = playerVisibleKnownFactTexts(facts, {
      narrativeCorpus: "",
      learnedFactTexts: new Set(),
    });
    expect(hidden).toEqual(["You are a surveyor and can read a waterline."]);

    const learned = playerVisibleKnownFactTexts(facts, {
      narrativeCorpus: "",
      learnedFactTexts: new Set([facts[1]!.text]),
    });
    expect(learned).toHaveLength(2);

    const narrated = playerVisibleKnownFactTexts(facts, {
      narrativeCorpus: "In the courtyard she admitted her quiet crush on you.",
      learnedFactTexts: new Set(),
    });
    expect(narrated).toHaveLength(2);
  });

  it("lists NPCs only after they appear in narration or state diff", () => {
    const roster = [{ name: "Mara Pell" }, { name: "Dunstan Orr" }, { name: "Sister Quill" }];
    const openingOnly = buildPlayerKnownNpcNames(
      [
        {
          narrativeText: "A woman in oilskins scrapes the hull.",
          stateDiff: emptyStateDiff(),
        },
      ],
      roster,
    );
    expect([...openingOnly]).toEqual([]);

    const afterMeet = buildPlayerKnownNpcNames(
      [
        {
          narrativeText: "A woman scrapes the hull.",
          stateDiff: emptyStateDiff(),
        },
        {
          narrativeText: "Her name is Mara Pell. Dunstan Orr keeps the ledger.",
          stateDiff: {
            ...emptyStateDiff(),
            npcsAdded: [
              {
                name: "Dunstan Orr",
                role: "Clerk",
                relationshipScore: 0,
                relationshipLabel: "Stranger",
                knownFacts: [],
              },
            ],
          },
        },
      ],
      roster,
    );
    expect([...afterMeet].sort()).toEqual(["Dunstan Orr", "Mara Pell"]);
  });

  it("collects factsLearned from played scenes", () => {
    const knowledge = buildNpcPlayerKnowledge([
      {
        narrativeText: "Turn zero.",
        stateDiff: emptyStateDiff(),
      },
      {
        narrativeText: "She smiled.",
        stateDiff: {
          ...emptyStateDiff(),
          npcsUpdated: [
            {
              name: "Mara",
              newName: null,
              relationshipDelta: 0,
              relationshipLabel: null,
              lastInteraction: null,
              factsLearned: [{ text: "You shared tea.", isSecret: false }],
              isActive: null,
              whoSummary: null,
            },
          ],
        },
      },
    ]);
    expect(knowledge.learnedFactTexts.has("You shared tea.")).toBe(true);
    expect(knowledge.narrativeCorpus).toContain("She smiled.");
  });
});
