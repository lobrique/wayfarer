import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState, useTransition } from "react";
import { apiPaths, type UpdateStoryRequest } from "@/contracts";
import { saveJson, toSaveError, type SaveError } from "./save-json";
import { followSaved, isDirty, keepEdit, readKeptEdit, type StoryEdit } from "./story-edit";

export interface StoryEditor {
  saved: string;
  /** Null while only reading. */
  text: string | null;
  isDirty: boolean;
  /** A newer version was saved after this edit began. `saved` holds it. */
  hasConflict: boolean;
  isSaving: boolean;
  hasSaved: boolean;
  wasRestored: boolean;
  error: string | null;
  start: () => void;
  change: (text: string) => void;
  /** Replaces the version in `saved`, and only that version. */
  save: () => void;
  discard: () => void;
  /** Leaves edit mode unless that would lose text. */
  stopIfUnchanged: () => void;
  /** Reopens edits left behind by an earlier visit. True if there were any. */
  restore: () => boolean;
}

export function useStoryEditor(worldId: string, saved: string): StoryEditor {
  const router = useRouter();
  const [storedEdit, setEdit] = useState<StoryEdit | null>(null);
  const [error, setError] = useState<SaveError | null>(null);
  const [hasSaved, setHasSaved] = useState(false);
  const [wasRestored, setWasRestored] = useState(false);
  const [isSaving, startSaving] = useTransition();

  const edit = followSaved(storedEdit, saved);
  const dirty = isDirty(edit);
  const hasConflict = edit !== null && edit.base !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const reset = () => {
    setError(null);
    setWasRestored(false);
  };

  return {
    saved,
    text: edit?.text ?? null,
    isDirty: dirty,
    hasConflict,
    isSaving,
    hasSaved,
    wasRestored,
    // Once the newer version is on screen, the conflict notice says it better.
    error: error && !(error.code === "edit_conflict" && hasConflict) ? error.message : null,
    start: () => {
      reset();
      setHasSaved(false);
      setEdit({ text: saved, base: saved });
    },
    change: (text) => {
      if (!edit) return;
      const next = { ...edit, text };
      setEdit(next);
      keepEdit(worldId, next);
    },
    save: () => {
      if (!edit) return;
      const request: UpdateStoryRequest = { storySoFar: edit.text, baseStorySoFar: saved };
      reset();
      startSaving(async () => {
        try {
          await saveJson(apiPaths.story(worldId), "PUT", request);
          keepEdit(worldId, null);
          // One transition, so the editor closes at the moment the new text arrives.
          startTransition(() => {
            setEdit(null);
            setHasSaved(true);
            router.refresh();
          });
        } catch (thrown) {
          const failure = toSaveError(thrown);
          setError(failure);
          if (failure.code === "edit_conflict") startTransition(() => router.refresh());
        }
      });
    },
    discard: () => {
      reset();
      setEdit(null);
      keepEdit(worldId, null);
    },
    stopIfUnchanged: () => {
      setHasSaved(false);
      if (!dirty) {
        reset();
        setEdit(null);
      }
    },
    restore: () => {
      if (edit) return dirty;
      const kept = followSaved(readKeptEdit(worldId), saved);
      if (!isDirty(kept)) return false;
      setEdit(kept);
      setWasRestored(true);
      return true;
    },
  };
}
