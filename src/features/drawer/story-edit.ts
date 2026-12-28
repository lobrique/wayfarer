import { z } from "zod";

/** An open edit of the story so far, and the exact saved text it started from. */
export interface StoryEdit {
  text: string;
  base: string;
}

/** The server trims what it saves, so spaces at the ends are not a change. */
export const isDirty = (edit: StoryEdit | null): boolean =>
  edit !== null && edit.text.trim() !== edit.base.trim();

/**
 * Brings an open edit up to date with the saved story. An edit with nothing of the
 * player's own in it moves to the new version. Otherwise it stays on its old base,
 * which is how the editor knows there is a conflict to show.
 */
export function followSaved(edit: StoryEdit | null, saved: string): StoryEdit | null {
  if (edit === null || edit.base === saved) return edit;
  const hasOwnText = isDirty(edit) && edit.text.trim() !== saved.trim();
  return hasOwnText ? edit : { text: saved, base: saved };
}

const storageKey = (worldId: string) => `wayfarer:story-edit:${worldId}`;
const storedEditSchema = z.object({ text: z.string(), base: z.string() });

/**
 * A copy of unsaved edits on this device. Phones close background apps without
 * asking the page first, and a back swipe cannot be stopped, so a warning alone
 * would still lose text. Storage can be full or turned off, and then only the
 * warning is left.
 */
export function keepEdit(worldId: string, edit: StoryEdit | null): void {
  try {
    if (isDirty(edit)) localStorage.setItem(storageKey(worldId), JSON.stringify(edit));
    else localStorage.removeItem(storageKey(worldId));
  } catch {}
}

export function readKeptEdit(worldId: string): StoryEdit | null {
  try {
    const parsed = storedEditSchema.safeParse(
      JSON.parse(localStorage.getItem(storageKey(worldId)) ?? "null"),
    );
    return parsed.success && isDirty(parsed.data) ? parsed.data : null;
  } catch {
    return null;
  }
}
