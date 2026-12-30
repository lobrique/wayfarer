import "server-only";
import { modelUsageStopSchema, type ModelUsageStop } from "@/contracts";

const STOP_RANK: Record<ModelUsageStop, number> = {
  saver: 0,
  balanced: 1,
  rich: 2,
  max: 3,
};

export interface SessionRampConfig {
  enabled: boolean;
  /** Narration stays capped while `turnNumber` is at most this value. */
  maxTurnNumber: number;
  /** Ramp ends once the play visit is at least this old (`last_opened_at` to now). */
  maxAgeMs: number;
  /** Highest drawer stop used for non-pivotal narration while the ramp is active. */
  capStop: ModelUsageStop;
}

export interface SessionRampInput {
  playerStop: ModelUsageStop;
  turnNumber: number;
  lastOpenedAt: Date | null;
  isPivotal?: boolean;
  deepScene?: boolean;
  /** Skips the ramp when the player set a one-turn model override. */
  oneTurnOverride?: boolean;
  now?: Date;
}

const DEFAULT_MAX_TURNS = 3;
const DEFAULT_MAX_AGE_MS = 20 * 60 * 1000;

export function readSessionRampConfig(
  env: Readonly<Record<string, string | undefined>>,
): SessionRampConfig {
  const disabled = env.MODEL_SESSION_RAMP?.trim().toLowerCase() === "off";
  const maxTurnNumber = parsePositiveInt(env.MODEL_SESSION_RAMP_MAX_TURNS, DEFAULT_MAX_TURNS);
  const maxAgeMs = parsePositiveInt(env.MODEL_SESSION_RAMP_MAX_AGE_MS, DEFAULT_MAX_AGE_MS);
  const capRaw = env.MODEL_SESSION_RAMP_CAP?.trim() ?? "saver";
  const capParsed = modelUsageStopSchema.safeParse(capRaw);
  const capStop = capParsed.success ? capParsed.data : "saver";

  return {
    enabled: !disabled && maxTurnNumber > 0 && maxAgeMs > 0,
    maxTurnNumber,
    maxAgeMs,
    capStop,
  };
}

export function minUsageStop(a: ModelUsageStop, b: ModelUsageStop): ModelUsageStop {
  return STOP_RANK[a] <= STOP_RANK[b] ? a : b;
}

/** Whether narration should still use the cheaper early-session cap. */
export function sessionRampActive(
  config: SessionRampConfig,
  turnNumber: number,
  lastOpenedAt: Date | null,
  now: Date = new Date(),
): boolean {
  if (!config.enabled) return false;
  if (turnNumber > config.maxTurnNumber) return false;
  if (lastOpenedAt === null) return true;
  return now.getTime() - lastOpenedAt.getTime() < config.maxAgeMs;
}

/**
 * Picks the usage stop for narration only. Caps drawer tier for early turns and
 * fresh play visits; pivotal scenes and Deep Scene keep the player's stop.
 */
export function effectiveNarrationUsageStop(
  config: SessionRampConfig,
  input: SessionRampInput,
): ModelUsageStop {
  const { playerStop, turnNumber, lastOpenedAt, isPivotal, deepScene, oneTurnOverride } = input;
  const now = input.now ?? new Date();

  if (oneTurnOverride || deepScene || isPivotal) return playerStop;
  if (!sessionRampActive(config, turnNumber, lastOpenedAt, now)) return playerStop;
  return minUsageStop(playerStop, config.capStop);
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}
