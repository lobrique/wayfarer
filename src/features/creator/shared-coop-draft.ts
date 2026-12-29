import type { SharedCoopMode } from "@/contracts";
import { editDraft, type Draft } from "./draft";

export function setSharedCoopMode(draft: Draft, mode: SharedCoopMode): Draft {
  const solo = mode === "solo";
  return editDraft(draft, {
    sharedCoop: {
      ...draft.sharedCoop,
      mode,
      ...(solo ? { coPlayerName: "", coPlayerNote: "", handoffNote: "" } : {}),
    },
  });
}
