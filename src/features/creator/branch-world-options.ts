import type { BranchWhatIf } from "@/contracts";

export type BranchWhatIfOption = {
  value: BranchWhatIf;
  label: string;
  description: string;
};

/** Fiction what-if lenses — safe for prompts and the public repo. */
export const BRANCH_WHAT_IF_OPTIONS: readonly BranchWhatIfOption[] = [
  {
    value: "new_term",
    label: "New term",
    description: "Same campus texture, but clubs and gossip reset for a fresh year.",
  },
  {
    value: "rival_circle",
    label: "Rival circle",
    description: "You belong to a different house, club, or ranked circle.",
  },
  {
    value: "scandal_echo",
    label: "Scandal echo",
    description: "Last term's rumor returns louder, with new angles.",
  },
  {
    value: "festival_shift",
    label: "Festival shift",
    description: "The big dance, duel, or exam week lands under different rules.",
  },
  {
    value: "transfer_arrival",
    label: "Transfer arrival",
    description: "An outsider shakes up seating charts and alliances.",
  },
  {
    value: "mentor_change",
    label: "Mentor change",
    description: "A trusted teacher or patron is gone, replaced, or exposed.",
  },
];
