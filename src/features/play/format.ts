import type { OutcomeTier, RollModifier, RollResult, StateChange } from "@/contracts";

const TIER_LABEL: Record<OutcomeTier, string> = {
  critical_failure: "Critical Failure",
  clean_failure: "Clean Failure",
  mixed_success: "Mixed Success",
  clean_success: "Clean Success",
  critical_success: "Critical Success",
};

function formatModifier(mod: RollModifier): string {
  const sign = mod.value > 0 ? "+" : "";
  return `${mod.label} (${sign}${mod.value})`;
}

/** One line for the inline roll pill, for example `d20 (14) + Silver-Tongued (+2) = 16 vs DC 16 · Clean Success`. */
export function formatRollLine(roll: RollResult): string {
  const modPart =
    roll.modifiers.length > 0 ? ` + ${roll.modifiers.map(formatModifier).join(" + ")}` : "";
  return `d20 (${roll.d20})${modPart} = ${roll.total} vs DC ${roll.dc} · ${TIER_LABEL[roll.tier]}`;
}

function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return String(delta);
  return "0";
}

const PLACEHOLDER_LABEL = /^(none|n\/a|same|null)$/i;

/** Weak models sometimes emit placeholder strings; hide those from pills only. */
export function isPlaceholderStateText(value: string): boolean {
  return PLACEHOLDER_LABEL.test(value.trim());
}

/** Drops state changes that would show incoherent placeholder text. */
export function filterStateChangesForDisplay(changes: StateChange[]): StateChange[] {
  return changes.filter(shouldDisplayStateChange);
}

function shouldDisplayStateChange(change: StateChange): boolean {
  switch (change.kind) {
    case "npc_met":
      return !isPlaceholderStateText(change.name) && !isPlaceholderStateText(change.role);
    case "relationship":
      return (
        !isPlaceholderStateText(change.name) &&
        (change.label === null || !isPlaceholderStateText(change.label))
      );
    case "item_gained":
    case "item_lost":
      return !isPlaceholderStateText(change.name);
    case "faction_met":
      return !isPlaceholderStateText(change.name) && !isPlaceholderStateText(change.label);
    case "reputation":
      return (
        !isPlaceholderStateText(change.name) &&
        (change.label === null || !isPlaceholderStateText(change.label))
      );
    case "location":
      return !isPlaceholderStateText(change.name);
    case "status":
      return !isPlaceholderStateText(change.label);
    case "coin":
      return change.delta !== 0;
    case "world_ended":
      return !isPlaceholderStateText(change.reason);
  }
}

/** Screen-reader announcement when someone appears for the first time this scene. */
export function formatNpcMetLiveAnnouncement(
  change: Extract<StateChange, { kind: "npc_met" }>,
): string {
  const role = change.role.trim();
  return role ? `You met ${change.name}, ${role}.` : `You met ${change.name}.`;
}

/** Short label for a state-change pill. */
export function formatStateChange(change: StateChange): string {
  switch (change.kind) {
    case "npc_met":
      return `Met: ${change.name}`;
    case "relationship":
      return change.label
        ? `${formatDelta(change.delta)} ${change.label}: ${change.name}`
        : `${formatDelta(change.delta)} Trust: ${change.name}`;
    case "item_gained":
      return change.quantity > 1
        ? `Gained: ${change.name} ×${change.quantity}`
        : `Gained: ${change.name}`;
    case "item_lost":
      return change.quantity > 1
        ? `Lost: ${change.name} ×${change.quantity}`
        : `Lost: ${change.name}`;
    case "faction_met":
      return `Met: ${change.name}`;
    case "reputation":
      return change.label
        ? `${change.name} ${formatDelta(change.delta)} (${change.label})`
        : `${change.name} ${formatDelta(change.delta)}`;
    case "location":
      return change.name;
    case "status":
      return change.label;
    case "coin":
      return change.delta > 0 ? `Coin +${change.delta}` : `Coin ${change.delta}`;
    case "world_ended":
      return change.reason;
  }
}
