/** Collapse extra blank lines so whitespace-pre-line reads as a single line between paragraphs. */
export function collapseNarrativeParagraphBreaks(text: string): string {
  if (!text) return text;
  return text.replace(/\n{2,}/g, "\n");
}
