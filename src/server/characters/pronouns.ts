import "server-only";
import type { Pronouns } from "@/contracts";
import { pronounsPresetSchema } from "@/contracts";

/** Stored on `characters.pronouns` as plain text. */
export function encodePronouns(pronouns: Pronouns): string {
  return pronouns.kind === "preset" ? pronouns.value : pronouns.value.trim();
}

export function decodePronouns(stored: string): Pronouns {
  const preset = pronounsPresetSchema.safeParse(stored);
  if (preset.success) return { kind: "preset", value: preset.data };
  return { kind: "custom", value: stored };
}
