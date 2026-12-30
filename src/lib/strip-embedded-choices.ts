/** A single line that looks like an inline menu option (A) …, 1. …, etc.). */
const LETTERED_CHOICE_LINE =
  /^\s*(?:[-*•]\s*)?(?:\(?[A-D]\)?[).:]\s+|\(?[1-4]\)?[).:]\s+).+$/i;

const CHOICE_BLOCK_HEADER =
  /^(?:what do you do|your options|choose(?:\s+one)?|you could|do you)[?:]?\s*$/i;

/**
 * Removes trailing lettered/numbered choice lists models sometimes append even when
 * structured choices are generated separately. Requires at least two consecutive
 * option lines so a lone "A." in prose is left alone.
 */
export function stripEmbeddedChoiceList(narrative: string): string {
  let lines = narrative.replace(/\s+$/, "").split("\n");

  const trimTrailingBlank = () => {
    while (lines.length > 0 && lines[lines.length - 1]!.trim() === "") {
      lines.pop();
    }
  };

  let changed = false;

  for (;;) {
    trimTrailingBlank();
    if (lines.length === 0) break;

    let end = lines.length;
    while (end > 0 && LETTERED_CHOICE_LINE.test(lines[end - 1]!)) {
      end -= 1;
    }
    const choiceLineCount = lines.length - end;
    if (choiceLineCount < 2) break;

    let start = end;
    if (start > 0 && CHOICE_BLOCK_HEADER.test(lines[start - 1]!.trim())) {
      start -= 1;
    }

    lines = lines.slice(0, start);
    changed = true;
  }

  if (!changed) return narrative;
  return lines.join("\n").replace(/\s+$/, "");
}