import type { SharedCoopMode } from "@/contracts";

export const SHARED_COOP_OPTIONS: {
  value: SharedCoopMode;
  label: string;
  description: string;
}[] = [
  {
    value: "solo",
    label: "Solo",
    description: "You play every turn in the library you are signed into.",
  },
  {
    value: "pass_and_play",
    label: "Pass-and-play",
    description: "Share one phone. Take turns choosing; pause on clear handoff beats.",
  },
  {
    value: "partner_libraries",
    label: "Primary & partner libraries",
    description:
      "Copy the same opening into both passcode libraries so each person has their own resume link.",
  },
];
