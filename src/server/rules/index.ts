import "server-only";
import type { RngFrequency, RollResult } from "@/contracts";
import type { ActionCheck } from "@/contracts/server";
import { outcomeTier, rollD20, type RollDie } from "./dice";
import { rollModifiers, type RollRequest, type RollState } from "./modifiers";
import type { FortuneLedger } from "./trait-modifiers";

export {
  modifierSources,
  type ModifierSources,
  type RollState,
  type TraitModifierSource,
} from "./modifiers";
export { TRAIT_MODIFIER_CAP } from "./trait-modifiers";
export {
  actionIsRisky,
  canUndoTurn,
  hardcoreDeathFromRoll,
  hardcoreDeathWarningIssued,
  HARDCORE_DEATH_REASON,
  reconcileTurnEnding,
  undoBlockedMessage,
} from "./consequences";

/** The roll to make, or null when the world's setting says the action simply happens. */
export function gateRoll(check: ActionCheck, frequency: RngFrequency): RollRequest | null {
  switch (frequency) {
    case "off":
      return null;
    case "key_moments":
      return check.roll?.isKeyMoment ? check.roll : null;
    case "frequent":
      return check.roll;
  }
}

/**
 * Turns an action check into a finished roll, or null when there is none. The
 * check only names what might help; `state` decides whether it does. Tests pass
 * `rollDie` to fix the result.
 */
export function rollForAction(
  check: ActionCheck,
  world: { rngFrequency: RngFrequency; state: RollState; fortune?: FortuneLedger },
  rollDie: RollDie = rollD20,
): RollResult | null {
  const roll = gateRoll(check, world.rngFrequency);
  if (!roll) return null;
  const d20 = rollDie();
  const fortune = world.fortune ?? { points: 0, spent: 0 };
  const modifiers = rollModifiers(roll, world.state, fortune);
  const total = modifiers.reduce((sum, modifier) => sum + modifier.value, d20);
  return {
    attempt: roll.attempt,
    d20,
    modifiers,
    total,
    dc: roll.dc,
    tier: outcomeTier(d20, total, roll.dc),
  };
}
