import type { Consequences } from "@/contracts";

/** §9.3-style breakdown shown under the consequences picker. */
export interface ConsequenceDetailRow {
  label: string;
  text: string;
}

export const CONSEQUENCE_DETAIL_ROWS: Record<Consequences, readonly ConsequenceDetailRow[]> = {
  forgiving: [
    { label: "Setbacks", text: "Sting for a scene or two, then the story opens a way back." },
    { label: "Injury & loss", text: "Bruises and embarrassments; rarely anything permanent." },
    { label: "Death", text: "Your character cannot die. Danger may still feel real." },
    { label: "Undo", text: "Rewind as often as you need between turns." },
  ],
  realistic: [
    { label: "Setbacks", text: "Choices echo for many scenes; recovery takes work." },
    { label: "Injury & loss", text: "Gear, reputation, and health can take lasting hits." },
    { label: "Death", text: "Possible only in rare, earned extremes—not from a casual roll." },
    { label: "Undo", text: "One rewind per turn after you commit a move." },
  ],
  hardcore: [
    { label: "Setbacks", text: "Failures can permanently scar people, places, and plans." },
    { label: "Injury & loss", text: "Allies, limbs, and futures can be lost for good." },
    { label: "Death", text: "A failed risky roll can end your character and the story." },
    { label: "Undo", text: "None once a turn is saved. Commit carefully." },
  ],
};
