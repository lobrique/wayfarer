import { useId, type RefObject } from "react";

/** Asks before unsaved story edits are thrown away. Escape keeps them. */
export function DiscardDialog({
  ref,
  onKeep,
  onDiscard,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  const id = useId();
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={id}
      aria-describedby={`${id}-about`}
      onClose={(event) => {
        if (event.currentTarget.returnValue === "discard") onDiscard();
        else onKeep();
      }}
      className="m-auto w-[min(20rem,calc(100vw-2rem))] rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <h2 id={id} className="font-serif text-lg font-semibold">
        Discard your story edits?
      </h2>
      <p id={`${id}-about`} className="mt-1 text-muted">
        They have not been saved.
      </p>
      <form method="dialog" className="mt-5 flex flex-wrap gap-2">
        <button value="keep" className="btn-primary">
          Keep editing
        </button>
        <button
          value="discard"
          className="min-h-11 rounded-lg border border-line px-4 font-medium text-danger"
        >
          Discard edits
        </button>
      </form>
    </dialog>
  );
}
