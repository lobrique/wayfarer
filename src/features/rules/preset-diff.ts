import { worldSettingsSchema, type WorldPreset, type WorldSettings } from "@/contracts";
import { presetSettings } from "@/features/creator/options";

export type RuleSettingKey = keyof WorldSettings;

/** Settings the Rules step and drawer expose for editing. */
export const RULE_SETTING_KEYS = worldSettingsSchema.keyof().options;

export function baselineSettings(preset: WorldPreset): WorldSettings {
  return presetSettings(preset);
}

export function isRuleChangedFromPreset(
  preset: WorldPreset,
  settings: WorldSettings,
  key: RuleSettingKey,
): boolean {
  return settings[key] !== baselineSettings(preset)[key];
}

export function changedRuleKeys(preset: WorldPreset, settings: WorldSettings): RuleSettingKey[] {
  const baseline = baselineSettings(preset);
  return RULE_SETTING_KEYS.filter((key) => settings[key] !== baseline[key]);
}

export function hasChangedRules(preset: WorldPreset, settings: WorldSettings): boolean {
  return changedRuleKeys(preset, settings).length > 0;
}

/** Patch that restores every rule field to this preset's defaults. */
export function resetRulesPatch(
  preset: WorldPreset,
  current: WorldSettings,
): Partial<WorldSettings> {
  const baseline = baselineSettings(preset);
  return Object.fromEntries(
    RULE_SETTING_KEYS.filter((key) => current[key] !== baseline[key]).map((key) => [
      key,
      baseline[key],
    ]),
  ) as Partial<WorldSettings>;
}
