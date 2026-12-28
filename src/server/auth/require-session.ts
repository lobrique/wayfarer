import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readAuthConfig } from "./config";
import { readSession, SESSION_COOKIE, type Session } from "./session";

/**
 * Call first in every page that loads data. The proxy already guards pages; this
 * keeps them closed if it is ever bypassed, and stops Next.js from running their
 * queries at build time. The returned user id scopes every world query.
 */
export const requireSession = cache(async (): Promise<Session> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSession(readAuthConfig(), token);
  if (!session) redirect("/unlock");
  return session;
});
