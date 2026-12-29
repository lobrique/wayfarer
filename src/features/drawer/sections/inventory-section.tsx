"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ApiErrorBody, InventoryItem } from "@/contracts";
import { namesMatch, useScrollToHighlight } from "../highlight-row";
import { postUseInventoryItem } from "../use-inventory-item";
import { EmptyNote, SectionHeading, Tag } from "./section-parts";

export function InventorySection({
  worldId,
  items,
  highlightName,
  onError,
}: {
  worldId: string;
  items: InventoryItem[];
  highlightName?: string;
  onError?: (error: ApiErrorBody) => void;
}) {
  const router = useRouter();
  const listRef = useScrollToHighlight(highlightName, items.length);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const handleUse = (item: InventoryItem) => {
    if (!item.isUsable || busyId) return;
    setBusyId(item.id);
    void postUseInventoryItem(worldId, item.id).then((result) => {
      if (result.ok) {
        startTransition(() => router.refresh());
      } else {
        onError?.(result.error);
      }
      setBusyId(null);
    });
  };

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
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  {item.isKeyItem && <Tag>Key item</Tag>}
                  {item.isUsable && (
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => handleUse(item)}
                      className="min-h-11 rounded-lg border border-line px-3 text-sm disabled:opacity-50"
                    >
                      {busyId === item.id ? "Using…" : "Use"}
                    </button>
                  )}
                </div>
              </div>
              {item.description && <p className="mt-1 text-muted">{item.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
