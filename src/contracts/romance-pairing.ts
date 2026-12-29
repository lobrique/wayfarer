import { z } from "zod";

/** Romantic arcs that involve the player character (second-person lead). */
export const playerRomancePairingSchema = z.enum(["man_with_woman_only"]);
export type PlayerRomancePairing = z.infer<typeof playerRomancePairingSchema>;

/** Romantic arcs between NPCs, not centered on the player. */
export const npcRomancePairingSchema = z.enum(["woman_woman_and_man_woman_only"]);
export type NpcRomancePairing = z.infer<typeof npcRomancePairingSchema>;

export const DEFAULT_PLAYER_ROMANCE_PAIRING: PlayerRomancePairing = "man_with_woman_only";
export const DEFAULT_NPC_ROMANCE_PAIRING: NpcRomancePairing = "woman_woman_and_man_woman_only";

/** Fiction-neutral labels for read-only UI. */
export const PLAYER_ROMANCE_PAIRING_UI: Record<PlayerRomancePairing, { label: string }> = {
  man_with_woman_only: {
    label: "Lead romances: man and woman only",
  },
};

export const NPC_ROMANCE_PAIRING_UI: Record<NpcRomancePairing, { label: string }> = {
  woman_woman_and_man_woman_only: {
    label: "Other romances: woman–woman or man–woman; not man–man",
  },
};

const PLAYER_LINES: Record<PlayerRomancePairing, string> = {
  man_with_woman_only:
    "Player romances: only arcs between a man and a woman. Treat the player character as the man in those arcs. Viable love interests for the player are women. Do not write woman–woman or man–man romantic arcs where the player is a party.",
};

const NPC_LINES: Record<NpcRomancePairing, string> = {
  woman_woman_and_man_woman_only:
    "Other-character romances (NPC/NPC, not the player): woman–woman and man–woman are allowed; never man–man. Background couples and subplots must follow this.",
};

/** Game Master and world-creation prompt text for pairing policy. */
export function describeRomancePairingPolicy(settings: {
  playerRomancePairing: PlayerRomancePairing;
  npcRomancePairing: NpcRomancePairing;
}): string {
  return [
    "Romance pairing policy (fiction only):",
    `- ${PLAYER_LINES[settings.playerRomancePairing]}`,
    `- ${NPC_LINES[settings.npcRomancePairing]}`,
  ].join("\n");
}
