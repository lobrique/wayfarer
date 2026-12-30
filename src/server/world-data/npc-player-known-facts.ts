import "server-only";
import type { KnownFact } from "@/contracts/server";
import type { StateDiff } from "@/contracts/server";
import { npcNamesMentionedInText } from "./sync-npc-in-scene";

/** Facts the player may see in Codex Remembers and in-play NPC sheets. */
export interface NpcPlayerKnowledge {
  narrativeCorpus: string;
  learnedFactTexts: ReadonlySet<string>;
}

const RELATIONSHIP_SPOILER =
  /\b(crush|crushing|in love with|attracted to|romantic feelings|secretly loves|pining for|smitten|fell for|harbors? feelings|longing for|romantic interest in|wants to date|heart belongs|yearns for)\b/i;

export function isRelationshipSpoilerFact(text: string): boolean {
  return RELATIONSHIP_SPOILER.test(text.trim());
}

/**
 * NPC names the player has encountered in played scenes (narration by name or state diff).
 * Used to hide pre-seeded cast from Codex until they enter the story.
 */
export function buildPlayerKnownNpcNames(
  scenes: readonly { narrativeText: string; stateDiff: StateDiff }[],
  npcRows: readonly { name: string }[],
): Set<string> {
  const names = new Set<string>();
  for (const scene of scenes) {
    for (const name of npcNamesMentionedInText(scene.narrativeText, npcRows)) {
      names.add(name);
    }
    for (const added of scene.stateDiff.npcsAdded) {
      names.add(added.name);
    }
    for (const updated of scene.stateDiff.npcsUpdated) {
      names.add(updated.newName ?? updated.name);
    }
  }
  return names;
}

export function buildNpcPlayerKnowledge(
  scenes: readonly { narrativeText: string; stateDiff: StateDiff }[],
): NpcPlayerKnowledge {
  const learnedFactTexts = new Set<string>();
  const narrativeParts: string[] = [];

  for (const scene of scenes) {
    if (scene.narrativeText.trim()) narrativeParts.push(scene.narrativeText);
    for (const update of scene.stateDiff.npcsUpdated) {
      for (const fact of update.factsLearned) {
        if (!fact.isSecret) learnedFactTexts.add(fact.text);
      }
    }
  }

  return {
    narrativeCorpus: narrativeParts.join("\n"),
    learnedFactTexts,
  };
}

const MENTION_STOP_WORDS = new Set([
  "secretly",
  "since",
  "spring",
  "term",
  "player",
  "protagonist",
  "character",
  "already",
  "quiet",
  "their",
  "the",
]);

function factMentionedInPlay(narrativeCorpus: string, factText: string): boolean {
  const corpus = narrativeCorpus.toLowerCase();
  const fact = factText.trim().toLowerCase();
  if (!fact) return false;
  if (corpus.includes(fact)) return true;
  if (!isRelationshipSpoilerFact(factText) || !RELATIONSHIP_SPOILER.test(corpus)) return false;
  const tokens = fact.match(/\b[a-z]{4,}\b/g) ?? [];
  return tokens.some((token) => !MENTION_STOP_WORDS.has(token) && corpus.includes(token));
}

export function playerVisibleKnownFactTexts(
  facts: readonly KnownFact[],
  knowledge: NpcPlayerKnowledge,
): string[] {
  const visible: string[] = [];
  for (const fact of facts) {
    if (fact.isSecret) continue;
    if (knowledge.learnedFactTexts.has(fact.text)) {
      visible.push(fact.text);
      continue;
    }
    if (isRelationshipSpoilerFact(fact.text)) {
      if (factMentionedInPlay(knowledge.narrativeCorpus, fact.text)) visible.push(fact.text);
      continue;
    }
    visible.push(fact.text);
  }
  return visible;
}
