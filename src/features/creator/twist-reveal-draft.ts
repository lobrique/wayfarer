import type { TwistRevealEarn, TwistRevealMode } from "@/contracts";
import { changeSettings, type Draft } from "./draft";

export function setTwistRevealMode(draft: Draft, mode: TwistRevealMode): Draft {
  const next = changeSettings(draft, { twistRevealMode: mode });
  if (mode === "plain_sight") {
    return changeSettings(next, { twistRevealNote: "" });
  }
  return next;
}

export function setTwistRevealEarn(draft: Draft, earn: TwistRevealEarn): Draft {
  return changeSettings(draft, { twistRevealEarn: earn });
}

export function setTwistRevealNote(draft: Draft, note: string): Draft {
  return changeSettings(draft, { twistRevealNote: note });
}
