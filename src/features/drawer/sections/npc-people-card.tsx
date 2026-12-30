"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import type { Faction, Npc } from "@/contracts";
import { npcAffinityBandClass } from "../npc-affinity-band";
import { npcColorClass } from "@/features/play/npc-color-class";
import { namesMatch } from "../highlight-row";
import { NpcProfileBody } from "../npc-profile-body";
import { Tag } from "./section-parts";

export function NpcPeopleCard({
  npc,
  factions,
  highlighted,
  compactPortrait = false,
  openWhen = false,
}: {
  npc: Npc;
  factions: readonly Faction[];
  highlighted?: boolean;
  /** On portrait, body starts collapsed when the cast is long. */
  compactPortrait?: boolean;
  openWhen?: boolean;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(!compactPortrait);
  const expanded = open || openWhen || highlighted;

  const tint = npcColorClass(npc);
  const affinityBand = npcAffinityBandClass(npc.relationshipScore);

  const headerBadges = (
    <div className="flex max-w-full flex-wrap justify-end gap-1.5">
      {npc.isLoveInterest && (
        <NpcBadge className={`border-current/40 ${tint}`}>Love interest</NpcBadge>
      )}
      {npc.inScene && npc.isActive && (
        <NpcBadge className="border-accent text-accent">Here</NpcBadge>
      )}
      {!npc.isActive && <Tag>No longer around</Tag>}
    </div>
  );

  const body = <NpcProfileBody npc={npc} factions={factions} />;

  const titleBlock = (
    <div className="min-w-0">
      <h4 className={`font-serif text-lg font-medium ${tint}`}>{npc.name}</h4>
      <p className="text-sm text-muted">{npc.role}</p>
    </div>
  );

  return (
    <li
      data-highlight={highlighted ? "true" : undefined}
      className={`rounded-xl border border-line bg-canvas p-4 data-[highlight=true]:ring-2 data-[highlight=true]:ring-accent motion-reduce:transition-none${affinityBand ? ` ${affinityBand}` : ""}`}
    >
      {compactPortrait ? (
        <>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => setOpen((current) => !current)}
            className="hidden min-h-11 w-full touch-manipulation items-start justify-between gap-2 text-left portrait-play:flex"
          >
            {titleBlock}
            <div className="flex shrink-0 items-start gap-1.5">
              {headerBadges}
              <ChevronDown
                className={`mt-1 size-4 shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
                aria-hidden
              />
            </div>
          </button>
          <div className="flex flex-wrap items-start justify-between gap-2 portrait-play:hidden">
            {titleBlock}
            {headerBadges}
          </div>
          <div id={panelId} className={expanded ? undefined : "portrait-play:hidden"}>
            {body}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            {titleBlock}
            {headerBadges}
          </div>
          {body}
        </>
      )}
    </li>
  );
}

function NpcBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`shrink-0 rounded-full border bg-surface px-2.5 py-1 text-sm ${className ?? "border-line text-muted"}`}
    >
      {children}
    </span>
  );
}

export function npcIsHighlighted(npc: Npc, highlightName?: string): boolean {
  return highlightName !== undefined && namesMatch(npc.name, highlightName);
}
