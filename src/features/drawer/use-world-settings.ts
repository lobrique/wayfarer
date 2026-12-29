import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useRef, useState, useTransition } from "react";
import { apiPaths, type UpdateSettingsRequest, type WorldSettings } from "@/contracts";
import { saveJson, toSaveError } from "./save-json";

export type SettingName = keyof WorldSettings;

export interface SettingsEditor {
  /** What to show: the saved settings with any change still being saved on top. */
  settings: WorldSettings;
  save: <Name extends SettingName>(name: Name, value: WorldSettings[Name]) => void;
  savePatch: (patch: UpdateSettingsRequest) => void;
  status: "idle" | "saving" | "saved";
  /** Why a setting went back to its saved value. */
  failures: Partial<Record<SettingName, string>>;
  clearMessages: () => void;
}

/**
 * Saves each change at once. The new value shows immediately and stays until the
 * refreshed page confirms it, or falls back to the saved one if saving fails.
 */
export function useWorldSettings(worldId: string, saved: WorldSettings): SettingsEditor {
  const router = useRouter();
  const [settings, applyChange] = useOptimistic(
    saved,
    (current: WorldSettings, change: UpdateSettingsRequest) => ({ ...current, ...change }),
  );
  const [isSaving, startSaving] = useTransition();
  const [hasSaved, setHasSaved] = useState(false);
  const [failures, setFailures] = useState<SettingsEditor["failures"]>({});
  // One request at a time, so quick changes to one setting are saved in the order they were made.
  const lastRequest = useRef<Promise<void>>(Promise.resolve());

  const setFailure = (name: SettingName, message?: string) =>
    setFailures(({ [name]: _previous, ...others }) =>
      message === undefined ? others : { ...others, [name]: message },
    );

  const enqueueSave = (change: UpdateSettingsRequest, names: SettingName[]) => {
    for (const name of names) setFailure(name);
    setHasSaved(false);
    startSaving(async () => {
      applyChange(change);
      const request = lastRequest.current.then(() =>
        saveJson(apiPaths.settings(worldId), "PATCH", change),
      );
      lastRequest.current = request.catch(() => {});
      try {
        await request;
        for (const name of names) setFailure(name);
        setHasSaved(true);
        startTransition(() => router.refresh());
      } catch (error) {
        const message = toSaveError(error).message;
        for (const name of names) setFailure(name, message);
      }
    });
  };

  return {
    settings,
    failures,
    status: isSaving ? "saving" : hasSaved ? "saved" : "idle",
    clearMessages: () => {
      setFailures({});
      setHasSaved(false);
    },
    save: (name, value) => enqueueSave({ [name]: value }, [name]),
    savePatch: (patch) => enqueueSave(patch, Object.keys(patch) as SettingName[]),
  };
}
