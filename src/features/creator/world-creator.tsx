"use client";

import { useCallback } from "react";
import { DRAFT_STORAGE_KEYS, loadDraft, newDraft } from "./draft";
import { CreatorWizard, buildClassicSteps } from "./creator-wizard";

/** Classic multi-genre creator (all presets). */
export function WorldCreator() {
  const loadClassic = useCallback(() => loadDraft(DRAFT_STORAGE_KEYS.classic), []);
  return (
    <CreatorWizard
      storageKey={DRAFT_STORAGE_KEYS.classic}
      initialDraft={newDraft}
      loadDraft={loadClassic}
      steps={buildClassicSteps()}
      unlockPath="/worlds/new/classic"
      startOverDraft={newDraft}
    />
  );
}

export type { StepProps } from "./creator-wizard";
