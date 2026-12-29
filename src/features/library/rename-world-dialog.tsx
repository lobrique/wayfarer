import { useId, type FormEvent, type RefObject } from "react";
import { INPUT } from "@/features/creator/fields";

/** Renames a world from the library card menu. */
export function RenameWorldDialog({
  ref,
  initialTitle,
  busy,
  error,
  onCancel,
  onRename,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  initialTitle: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onRename: (title: string) => void;
}) {
  const id = useId();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("title");
    if (!(field instanceof HTMLInputElement)) return;
    const title = field.value.trim();
    if (title) onRename(title);
  };

  return (
    <dialog
      ref={ref}
      role="dialog"
      aria-labelledby={id}
      onClose={onCancel}
      onCancel={(event) => {
        event.preventDefault();
        ref.current?.close();
      }}
      className="m-auto w-[min(20rem,calc(100vw-2rem))] rounded-2xl bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <h2 id={id} className="font-serif text-lg font-semibold">
        Rename world
      </h2>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label htmlFor={`${id}-title`} className="text-sm font-medium">
          Library title
        </label>
        <input
          id={`${id}-title`}
          name="title"
          defaultValue={initialTitle}
          maxLength={80}
          autoComplete="off"
          autoCapitalize="words"
          disabled={busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${INPUT} h-12 font-serif text-lg`}
        />
        {error ? (
          <p id={`${id}-error`} className="text-sm text-danger">
            {error}
          </p>
        ) : (
          <p className="text-sm text-muted">Must be unique in this library account.</p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            type="submit"
            disabled={busy}
            className="btn-primary min-h-11 flex-1 disabled:opacity-50"
          >
            Save title
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => ref.current?.close()}
            className="min-h-11 flex-1 rounded-lg border border-line bg-transparent px-4 font-medium"
          >
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
