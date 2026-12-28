import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { readAuthConfig } from "@/server/auth/config";
import { matchPasscode, safeReturnPath } from "@/server/auth/gate";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/server/auth/session";
import { allowUnlockAttempt, clearUnlockAttempts } from "@/server/auth/throttle";

type UnlockError = "incorrect" | "throttled" | "unavailable";

// Vercel overwrites these headers, so a client cannot choose its own address
// there. Elsewhere it could, and the overall limit still applies.
function clientAddress(request: NextRequest): string {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/** A plain form post, so unlocking works before any script loads. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => new FormData());
  const next = safeReturnPath(form.get("next"));

  const redirect = (path: string) =>
    new NextResponse(null, { status: 303, headers: { Location: path } });
  const refuse = (error: UnlockError) => {
    const query = new URLSearchParams({ error });
    if (next !== "/") query.set("next", next);
    return redirect(`/unlock?${query}`);
  };

  const config = readAuthConfig();
  if (!config) return refuse("unavailable");

  const guess = form.get("passcode");
  if (typeof guess !== "string" || !guess.trim()) return refuse("incorrect");

  try {
    const db = await getDb();
    const address = clientAddress(request);
    if (!(await allowUnlockAttempt(db, config.secret, address))) return refuse("throttled");
    const userId = matchPasscode(config, guess);
    if (!userId) return refuse("incorrect");
    await clearUnlockAttempts(db, config.secret, address);
    const response = redirect(next);
    response.cookies.set(
      SESSION_COOKIE,
      await createSessionToken(config, userId),
      sessionCookieOptions,
    );
    return response;
  } catch (error) {
    // Without the attempt counter there is no limit on guessing, so refuse.
    console.error("Unlock failed", error);
    return refuse("unavailable");
  }
}
