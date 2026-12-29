import type { BranchWhatIf, BranchWorldMode, LibraryWorldSummary } from "@/contracts";
import { choosePreset, editDraft, type Draft } from "./draft";

export function setBranchWorldMode(draft: Draft, mode: BranchWorldMode): Draft {
  if (mode === draft.branchWorld.mode) return draft;
  if (mode === "fresh") {
    return editDraft(draft, {
      branchWorld: { mode: "fresh", sourceWorldId: null, whatIf: null, note: "" },
    });
  }
  return editDraft(draft, {
    branchWorld: { ...draft.branchWorld, mode: "fork", whatIf: draft.branchWorld.whatIf },
  });
}

export function selectBranchSource(draft: Draft, world: LibraryWorldSummary): Draft {
  const withSource = editDraft(draft, {
    branchWorld: {
      ...draft.branchWorld,
      mode: "fork",
      sourceWorldId: world.id,
      whatIf: draft.branchWorld.whatIf,
    },
  });
  if (withSource.preset !== world.preset) {
    return choosePreset(withSource, world.preset);
  }
  return withSource;
}

export function clearBranchSource(draft: Draft): Draft {
  return editDraft(draft, {
    branchWorld: { ...draft.branchWorld, sourceWorldId: null, whatIf: null },
  });
}

export function setBranchWhatIf(draft: Draft, whatIf: BranchWhatIf): Draft {
  return editDraft(draft, { branchWorld: { ...draft.branchWorld, whatIf } });
}
