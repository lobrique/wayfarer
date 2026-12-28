import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readAuthConfig } from "@/server/auth/config";
import { safeReturnPath } from "@/server/auth/gate";
import { isValidSession, SESSION_COOKIE } from "@/server/auth/session";

export const metadata: Metadata = { title: "Unlock" };

const MESSAGES: Record<string, string> = {
  incorrect: "That passcode is not right.",
  throttled: "Too many tries. Wait 15 minutes, then try again.",
  unavailable: "Wayfarer could not check your passcode. Try again shortly.",
};

export default async function UnlockPage({ searchParams }: PageProps<"/unlock">) {
  const query = await searchParams;
  const next = safeReturnPath(query.next);
  const config = readAuthConfig();
  if (await isValidSession(config, (await cookies()).get(SESSION_COOKIE)?.value)) redirect(next);

  const message = typeof query.error === "string" ? MESSAGES[query.error] : undefined;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12">
      <h1 className="font-serif text-4xl font-semibold tracking-tight">Wayfarer</h1>
      {config ? (
        <form method="post" action="/api/unlock" className="mt-8 flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          <label className="flex flex-col gap-2 text-sm font-medium">
            Passcode
            <input
              type="password"
              name="passcode"
              required
              autoFocus
              autoComplete="current-password"
              aria-describedby={message ? "unlock-error" : undefined}
              aria-invalid={message ? true : undefined}
              className="h-12 rounded-lg border border-line bg-surface px-3 text-base"
            />
          </label>
          {message && (
            <p id="unlock-error" role="alert" className="text-sm text-danger">
              {message}
            </p>
          )}
          <button type="submit" className="btn-primary">
            Unlock
          </button>
        </form>
      ) : (
        <p role="alert" className="mt-6 leading-relaxed text-muted">
          Wayfarer is locked because its passcode or session secret is missing or too short. Set
          both on the server, then reload.
        </p>
      )}
    </main>
  );
}
