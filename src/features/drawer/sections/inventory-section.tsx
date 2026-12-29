import type { InventoryItem } from "@/contracts";
import { namesMatch, useScrollToHighlight } from "../highlight-row";
import { EmptyNote, SectionHeading, Tag } from "./section-parts";

export function InventorySection({
  items,
  highlightName,
}: {
  items: InventoryItem[];
  highlightName?: string;
}) {
  const listRef = useScrollToHighlight(highlightName, items.length);
  return (
    <>
      <SectionHeading>Inventory</SectionHeading>
      {items.length === 0 ? (
        <EmptyNote>You are carrying nothing.</EmptyNote>
      ) : (
        <ul ref={listRef} className="divide-y divide-line">
          {items.map((item) => (
            <li
              key={item.id}
              data-highlight={namesMatch(item.name, highlightName) ? "true" : undefined}
              className="py-4 data-[highlight=true]:-mx-2 data-[highlight=true]:rounded-lg data-[highlight=true]:px-2 data-[highlight=true]:ring-2 data-[highlight=true]:ring-accent motion-reduce:transition-none"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-serif text-lg font-medium">
                  {item.name}
                  {item.quantity > 1 && (
                    <span className="ml-2 font-sans text-base text-muted">× {item.quantity}</span>
                  )}
                </h4>
                {item.isKeyItem && <Tag>Key item</Tag>}
              </div>
              {item.description && <p className="mt-1 text-muted">{item.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
