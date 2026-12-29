import type { CastSize, RomancePov, StoryScope } from "@/contracts/cast-scope";
import { editDraft, type Draft } from "./draft";

export function setCastSize(draft: Draft, castSize: CastSize): Draft {
  return editDraft(draft, { castScope: { ...draft.castScope, castSize } });
}

export function setRomancePov(draft: Draft, pov: RomancePov): Draft {
  return editDraft(draft, { castScope: { ...draft.castScope, pov } });
}

export function setStoryScope(draft: Draft, scope: StoryScope): Draft {
  return editDraft(draft, { castScope: { ...draft.castScope, scope } });
}
