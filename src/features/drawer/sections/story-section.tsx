import { useEffect, useId, useRef } from "react";
import { STORY_SO_FAR_MAX_LENGTH } from "@/contracts";
import type { StoryEditor } from "../use-story-editor";
import { EmptyNote, SectionHeading } from "./section-parts";

const SECONDARY_BUTTON =
  "min-h-11 rounded-lg border border-line px-4 font-medium disabled:opacity-50";

export function StorySection({
  editor,
  onCancel,
}: {
  editor: StoryEditor;
  /** Leaves the editor, asking first when there are unsaved edits. */
  onCancel: () => void;
}) {
  const id = useId();
  const editButton = useRef<HTMLButtonElement>(null);
  const { text, saved, hasConflict, isSaving } = editor;
  const isEditing = text !== null;

  // Leaving the editor removes the focused control, so hand focus to the one that replaces it.
  const wasEditing = useRef(isEditing);
  useEffect(() => {
    if (wasEditing.current && !isEditing && editButton.current?.closest("dialog")?.open) {
      editButton.current.focus();
    }
    wasEditing.current = isEditing;
  }, [isEditing]);

  if (!isEditing) {
    return (
      <>
        <div className="flex items-center justify-between gap-3">
          <SectionHeading>Story So Far</SectionHeading>
          <button
            ref={editButton}
            type="button"
            onClick={editor.start}
            className={SECONDARY_BUTTON}
            aria-label="Edit story so far"
          >
            Edit
          </button>
        </div>
        <p role="status" className="text-sm text-muted">
          {editor.hasSaved && "Saved. The next turn will use it."}
        </p>
        {saved ? (
          <p className="mt-3 font-serif text-lg leading-relaxed break-words whitespace-pre-line">
            {saved}
          </p>
        ) : (
          <EmptyNote>
            Nothing here yet. A summary builds up as you play, and you can write your own.
          </EmptyNote>
        )}
      </>
    );
  }

  const excess = text.trim().length - STORY_SO_FAR_MAX_LENGTH;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        editor.save();
      }}
    >
      {/* Above the text, so an on-screen keyboard does not cover the buttons. */}
      <div className="sticky -top-4 -mx-4 -mt-4 border-b border-line bg-surface px-4 py-3">
        <SectionHeading>Story So Far</SectionHeading>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={isSaving || excess > 0 || !editor.isDirty}
            className="btn-primary disabled:opacity-50"
          >
            {isSaving ? "Saving…" : hasConflict ? "Replace with mine" : "Save"}
          </button>
          <button type="button" disabled={isSaving} onClick={onCancel} className={SECONDARY_BUTTON}>
            {hasConflict ? "Use the newer version" : "Cancel"}
          </button>
        </div>
      </div>

      {editor.error && (
        <p role="alert" className="mt-3 text-danger">
          Not saved. {editor.error}
        </p>
      )}
      {excess > 0 && (
        <p role="status" className="mt-3 text-danger">
          Too long to save. Shorten it by {excess.toLocaleString("en")}{" "}
          {excess === 1 ? "character" : "characters"}.
        </p>
      )}
      {hasConflict ? (
        <div role="alert" className="mt-3 rounded-lg border border-danger p-3">
          <p className="font-medium">A newer version was saved while you were editing.</p>
          <p className="mt-1 text-sm text-muted">
            Your edits are still below. Copy over anything you want to keep from the newer version:
          </p>
          <p
            data-testid="newer-story"
            className="mt-2 font-serif leading-relaxed break-words whitespace-pre-line"
          >
            {saved || "It is empty."}
          </p>
        </div>
      ) : (
        editor.wasRestored && (
          <p role="status" className="mt-3 text-sm text-muted">
            These are unsaved edits from your last visit.
          </p>
        )
      )}

      <label htmlFor={id} className="sr-only">
        Story so far
      </label>
      <p id={`${id}-about`} className="mt-3 text-sm text-muted">
        The storyteller reads this before every turn.
      </p>
      <textarea
        id={id}
        autoFocus
        aria-describedby={`${id}-about`}
        value={text}
        readOnly={isSaving}
        rows={14}
        onChange={(event) => editor.change(event.target.value)}
        className="mt-2 field-sizing-content min-h-64 w-full resize-none rounded-lg border border-muted bg-canvas p-3 font-serif text-lg leading-relaxed"
      />
    </form>
  );
}
