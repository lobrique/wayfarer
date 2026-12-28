import type { InventoryItem } from "@/contracts";
import { EmptyNote, SectionHeading, Tag } from "./section-parts";

export function InventorySection({ items }: { items: InventoryItem[] }) {
  return (
    <>
      <SectionHeading>Inventory</SectionHeading>
      {items.length === 0 ? (
        <EmptyNote>You are carrying nothing.</EmptyNote>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="py-4">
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
