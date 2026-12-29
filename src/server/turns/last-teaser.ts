import "server-only";
import { teaserFromFirstSentence } from "@/lib/teaser-from-narrative";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { FAKE_MODEL_ID } from "@/server/model/fake";
import type { ModelProvider } from "@/server/model";
import { recordModelUsage } from "@/server/model/usage-budget";

export { teaserFromFirstSentence } from "@/lib/teaser-from-narrative";

export function libraryTeaserPrompt(narrative: string): { system: string; user: string } {
  return {
    system:
      "Write exactly one hook sentence for a story library card. No quotes, no title, no character names unless essential. Present tense or immediate past only.",
    user: `Latest scene:\n\n${narrative.trim().slice(0, 2_500)}`,
  };
}

/** Fake model uses the first-sentence rule; live models use the saver tier. */
export async function resolveLastTeaser(
  narrativeText: string,
  narrationModelId: string,
  provider: ModelProvider,
  userId: SessionUserId,
  db: Db,
  signal: AbortSignal | undefined,
): Promise<string> {
  if (narrationModelId === FAKE_MODEL_ID) {
    return teaserFromFirstSentence(narrativeText);
  }
  const prompt = libraryTeaserPrompt(narrativeText);
  const routing = { usageStop: "saver" as const };
  const { text } = await provider.generateText({
    task: "library_teaser",
    routing,
    system: prompt.system,
    messages: [{ role: "user", content: prompt.user }],
    signal,
  });
  await recordModelUsage(userId, "library_teaser", routing, db);
  const line =
    text
      .trim()
      .split("\n")
      .find((row) => row.trim())
      ?.trim() ?? "";
  return line ? teaserFromFirstSentence(line) : teaserFromFirstSentence(narrativeText);
}
