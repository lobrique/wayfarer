import "server-only";

const MIN_PASSCODE_LENGTH = 8;
const MIN_SECRET_LENGTH = 32;

export interface AuthConfig {
  passcode: string;
  /** Null when `WAYFARER_PARTNER_PASSCODE` is unset. A short value locks the app. */
  partnerPasscode: string | null;
  secret: string;
}

const configuredPasscode = (value: string | undefined): string | null => {
  const trimmed = value?.trim() ?? "";
  return trimmed.length === 0 ? null : trimmed;
};

/** Null when a required setting is missing or too short to be safe. Callers must then refuse access. */
export function readAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig | null {
  const passcode = configuredPasscode(env.WAYFARER_PASSCODE);
  const partnerPasscode = configuredPasscode(env.WAYFARER_PARTNER_PASSCODE);
  const secret = env.SESSION_SECRET?.trim();
  if (!passcode || passcode.length < MIN_PASSCODE_LENGTH) return null;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  if (partnerPasscode && partnerPasscode.length < MIN_PASSCODE_LENGTH) return null;
  return { passcode, partnerPasscode, secret };
}
