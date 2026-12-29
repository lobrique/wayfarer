import { useId, type RefObject } from "react";

/** Confirms before a world is removed from the library. Escape keeps it. */
export function DeleteWorldDialog({
  ref,
  title,
  onKeep,
  onDelete,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  onKeep: () => void;
  onDelete: () => void;
}) {
  const id = useId();
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby={id}
      aria-describedby={`${id}-about`}
      onClose={(event) => {
        if (event.currentTarget.returnValue === "delete") onDelete();
        else onKeep();
      }}
      className="m-auto w-[min(20rem,calc(100vw-2rem))] rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <h2 id={id} className="font-serif text-lg font-semibold">
        Delete {title}?
      </h2>
      <p id={`${id}-about`} className="mt-1 text-muted">
        Its story, people and places are gone for good. This cannot be undone.
      </p>
      <form method="dialog" className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button value="keep" className="btn-primary min-h-11 flex-1">
          Keep world
        </button>
        <button
          value="delete"
          className="min-h-11 flex-1 rounded-lg border border-danger bg-transparent px-4 font-medium text-danger"
        >
          Delete world
        </button>
      </form>
    </dialog>
  );
}
