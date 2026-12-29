import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/server/auth/session";

/** Clears the session cookie so another passcode can unlock a different library. */
export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/unlock", request.url), 303);
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
