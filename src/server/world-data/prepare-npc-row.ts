import "server-only";
import type { LoveInterestMode } from "@/contracts";
import type { NewNpc } from "@/contracts/server";
import { assignColorIndex, defaultWhoSummary, inferLoveInterest } from "./npc-colors";

export interface PreparedNpcInsert extends NewNpc {
  colorIndex: number;
  whoSummary: string;
  isLoveInterest: boolean;
  inScene: boolean;
  affectionScore: number;
  jealousyScore: number;
  factionName: string | null;
}

export function prepareNpcForInsert(
  npc: NewNpc,
  existing: readonly { colorIndex: number; isLoveInterest: boolean }[],
  loveInterestMode: LoveInterestMode,
): PreparedNpcInsert {
  const isLoveInterest = inferLoveInterest(npc.role, npc.isLoveInterest);
  const colorIndex = assignColorIndex(existing, isLoveInterest, loveInterestMode);
  const whoSummary = npc.whoSummary?.trim() || defaultWhoSummary(npc.role, npc.knownFacts);
  return {
    ...npc,
    isLoveInterest,
    colorIndex,
    whoSummary,
    inScene: false,
    affectionScore: 0,
    jealousyScore: 0,
    factionName: null,
  };
}

export function prepareNpcBatch(
  batch: readonly NewNpc[],
  existing: readonly { colorIndex: number; isLoveInterest: boolean }[],
  loveInterestMode: LoveInterestMode,
): PreparedNpcInsert[] {
  const rows: PreparedNpcInsert[] = [];
  for (const npc of batch) {
    const prepared = prepareNpcForInsert(npc, [...existing, ...rows], loveInterestMode);
    rows.push(prepared);
  }
  return rows;
}
