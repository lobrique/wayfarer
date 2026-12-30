import "server-only";
import type { GeneratedChoice } from "@/contracts";

export interface RedundantChoiceContext {
  /** Scene narration the player just read. */
  narration: string;
  /** Plain-text description of the player's action this turn; null on opening. */
  playerAction?: string | null;
}

/** Drops choices that near-duplicate the last player action or closing narration beat. */
export function filterRedundantChoices(
  choices: GeneratedChoice[],
  context: RedundantChoiceContext,
): GeneratedChoice[] {
  const references = referencePhrases(context);
  if (references.length === 0) return choices;
  return choices.filter((choice) => !references.some((ref) => textsAreNearDuplicate(choice.text, ref)));
}

function referencePhrases(context: RedundantChoiceContext): string[] {
  const refs: string[] = [];
  const action = context.playerAction?.trim();
  if (action) refs.push(action);
  for (const sentence of lastNarrationSentences(context.narration, 2)) refs.push(sentence);
  return refs;
}

function lastNarrationSentences(narration: string, count: number): string[] {
  const trimmed = narration.trim();
  if (!trimmed) return [];
  const sentences = trimmed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.slice(-count);
}

export function textsAreNearDuplicate(a: string, b: string): boolean {
  const na = normalizeChoiceText(a);
  const nb = normalizeChoiceText(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const ya = stripLeadingYou(na);
  const yb = stripLeadingYou(nb);
  if (ya === yb) return true;

  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length >= 12 && longer.includes(shorter)) return true;

  const wordsA = significantWords(na);
  const wordsB = significantWords(nb);
  if (wordsA.size === 0 || wordsB.size === 0) return false;
  let intersection = 0;
  for (const word of wordsA) {
    if (wordsB.has(word)) intersection++;
  }
  const union = new Set([...wordsA, ...wordsB]).size;
  return intersection / union >= 0.85;
}

function normalizeChoiceText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripLeadingYou(text: string): string {
  return text.replace(/^you\s+/, "");
}

function significantWords(text: string): Set<string> {
  const stop = new Set([
    "a",
    "an",
    "the",
    "to",
    "and",
    "or",
    "of",
    "in",
    "on",
    "at",
    "is",
    "are",
    "what",
    "how",
    "that",
    "this",
    "your",
    "her",
    "his",
    "their",
    "s",
  ]);
  return new Set(
    text
      .split(" ")
      .filter((w) => w.length > 2 && !stop.has(w)),
  );
}