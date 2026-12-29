import type { InspiredByTrope } from "@/contracts";
import { editDraft, type Draft } from "./draft";
import { MAX_INSPIRED_BY_TROPES } from "./inspired-by-options";

export function toggleInspiredByTrope(draft: Draft, trope: InspiredByTrope): Draft {
  const current = draft.inspiredBy.tropes;
  if (current.includes(trope)) {
    return editDraft(draft, {
      inspiredBy: { ...draft.inspiredBy, tropes: current.filter((id) => id !== trope) },
    });
  }
  if (current.length >= MAX_INSPIRED_BY_TROPES) return draft;
  return editDraft(draft, {
    inspiredBy: { ...draft.inspiredBy, tropes: [...current, trope] },
  });
}
