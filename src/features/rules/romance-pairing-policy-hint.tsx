import {
  NPC_ROMANCE_PAIRING_UI,
  PLAYER_ROMANCE_PAIRING_UI,
  type WorldSettings,
} from "@/contracts";

/** Read-only pairing policy; shown on narrow mobile portrait in creator and drawer. */
export function RomancePairingPolicyHint({ settings }: { settings: WorldSettings }) {
  const player = PLAYER_ROMANCE_PAIRING_UI[settings.playerRomancePairing];
  const npc = NPC_ROMANCE_PAIRING_UI[settings.npcRomancePairing];
  return (
    <div className="hidden rounded-lg border border-line bg-canvas p-3 text-sm portrait-play:block">
      <p className="font-medium">Romance pairing</p>
      <ul className="mt-2 list-inside list-disc space-y-1 text-muted">
        <li>{player.label}</li>
        <li>{npc.label}</li>
      </ul>
    </div>
  );
}