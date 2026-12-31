import "server-only";
import { normalizeName } from "./names";

/**
 * Tokens the scene_outcome model sometimes emits in `newName` (e.g. mirroring
 * relationship standing or prompt wording like "same people") instead of a real name.
 */
const REJECTED_NPC_RENAME_TOKENS = new Set([
  "same",
  "none",
  "null",
  "unknown",
  "stranger",
  "neutral",
  "friendly",
  "hostile",
  "wary",
  "trusting",
  "ally",
  "acquaintance",
  "n/a",
  "na",
]);

export function isRejectedNpcRenameName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  return REJECTED_NPC_RENAME_TOKENS.has(normalizeName(trimmed));
}

export interface ResolvedNpcRename {
  /** Name written to `npcs.name`. */
  appliedName: string;
  /** Value stored on `state_diff.npcsUpdated[].newName` (null when rename skipped). */
  storedNewName: string | null;
}

/**
 * Picks the NPC name to persist after a turn update. Rejects garbage renames and
 * skips renames that would violate `npcs_world_name_unique`.
 */
export function resolveNpcRenameName(
  currentName: string,
  proposedNewName: string | null | undefined,
  npcRows: readonly { id: string; name: string }[],
  selfId: string,
): ResolvedNpcRename {
  if (proposedNewName == null) {
    return { appliedName: currentName, storedNewName: null };
  }

  const trimmed = proposedNewName.trim();
  if (isRejectedNpcRenameName(trimmed)) {
    return { appliedName: currentName, storedNewName: null };
  }

  if (normalizeName(trimmed) === normalizeName(currentName)) {
    return { appliedName: currentName, storedNewName: null };
  }

  const collides = npcRows.some(
    (npc) => npc.id !== selfId && normalizeName(npc.name) === normalizeName(trimmed),
  );
  if (collides) {
    return { appliedName: currentName, storedNewName: null };
  }

  return { appliedName: trimmed, storedNewName: trimmed };
}
