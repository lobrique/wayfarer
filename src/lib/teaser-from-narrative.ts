const MAX_TEASER_LENGTH = 160;

/** First sentence of scene prose, for library cards and deterministic test models. */
export function teaserFromFirstSentence(narrative: string): string {
  const flat = narrative.trim().replace(/\s+/g, " ");
  if (!flat) return "";
  const match = flat.match(/^(.+?[.!?])(?:\s|$)/);
  const sentence = (match?.[1] ?? flat).trim();
  if (sentence.length <= MAX_TEASER_LENGTH) return sentence;
  return `${sentence.slice(0, MAX_TEASER_LENGTH - 1).trimEnd()}…`;
}
