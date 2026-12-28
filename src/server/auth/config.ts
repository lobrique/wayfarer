import "server-only";

const MIN_PASSCODE_LENGTH = 8;
const MIN_SECRET_LENGTH = 32;

export interface AuthConfig {
  passcode: string;
  secret: string;
}

/** Null when either setting is missing or too short to be safe. Callers must then refuse access. */
export function readAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfig | null {
  const passcode = env.WAYFARER_PASSCODE?.trim();
  const secret = env.SESSION_SECRET?.trim();
  if (!passcode || passcode.length < MIN_PASSCODE_LENGTH) return null;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  return { passcode, secret };
}
