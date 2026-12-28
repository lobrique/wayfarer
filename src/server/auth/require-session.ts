import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { readAuthConfig } from "./config";
import { isValidSession, SESSION_COOKIE } from "./session";

/**
 * Call first in every page that loads data. The proxy already guards pages; this
 * keeps them closed if it is ever bypassed, and stops Next.js from running their
 * queries at build time.
 */
export const requireSession = cache(async (): Promise<void> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isValidSession(readAuthConfig(), token))) redirect("/unlock");
});
