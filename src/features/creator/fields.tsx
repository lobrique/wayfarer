import type { ReactNode } from "react";
import { ChangedMarker } from "@/features/rules/changed-marker";
import type { Option } from "./options";

export const INPUT =
  "w-full scroll-mb-48 rounded-lg border border-line bg-surface px-3 text-base text-ink placeholder:text-muted aria-invalid:border-danger";

const CHOICE =
  "relative cursor-pointer rounded-lg border border-line bg-surface has-checked:border-accent has-checked:bg-accent/15 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent";

/** Radio buttons as large tap targets: one row for short labels, or a list with descriptions. */
export function OptionGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  layout = "row",
  changed = false,
}: {
  /** Omit when an outer label names the group. */
  legend?: string;
  name: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  layout?: "row" | "grid" | "list";
  /** Shows a dot when this rule differs from the preset default. */
  changed?: boolean;
}) {
  const isList = layout === "list";
  const selected = options.find((option) => option.value === value);

  return (
    <fieldset>
      {legend !== undefined && (
        <legend className="mb-2 font-medium">
          {legend}
          <ChangedMarker changed={changed} />
        </legend>
      )}
      <div
        className={
          { row: "flex gap-2", grid: "grid grid-cols-2 gap-2", list: "flex flex-col gap-2" }[layout]
        }
      >
        {options.map((option) => {
          const labelId = `${name}-${option.value}-label`;
          const descId = `${name}-${option.value}-desc`;
          const paceId = `${name}-${option.value}-pace`;
          const describedBy =
            isList && (option.description || option.paceNote)
              ? [option.description ? descId : null, option.paceNote ? paceId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              : undefined;

          return (
            <label
              key={option.value}
              className={`${CHOICE} flex min-h-12 flex-1 flex-col justify-center ${isList ? "px-4 py-2.5" : "items-center px-2 py-1 text-center text-sm font-medium"}`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={option.value === value}
                onChange={() => onChange(option.value)}
                className="sr-only"
                aria-labelledby={isList ? labelId : undefined}
                aria-describedby={describedBy}
              />
              <span
                id={isList ? labelId : undefined}
                className={isList ? "font-medium" : undefined}
              >
                {option.label}
              </span>
              {isList && option.description && (
                <span id={descId} className="text-sm text-muted">
                  {option.description}
                </span>
              )}
              {isList && option.paceNote && (
                <span id={paceId} className="text-xs text-muted">
                  {option.paceNote}
                </span>
              )}
            </label>
          );
        })}
      </div>
      {!isList && (selected?.description || selected?.paceNote) && (
        <div className="mt-2 space-y-1">
          {selected?.description && <p className="text-sm text-muted">{selected.description}</p>}
          {selected?.paceNote && <p className="text-xs text-muted">{selected.paceNote}</p>}
        </div>
      )}
    </fieldset>
  );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 text-sm text-danger">
      {children}
    </p>
  );
}

export { CHOICE };
