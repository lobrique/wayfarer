import { NextResponse, type NextRequest } from "next/server";
import type { ApiErrorResponse } from "@/contracts";
import { readAuthConfig } from "@/server/auth/config";
import { isApiPath, isPublicPath } from "@/server/auth/gate";
import { isValidSession, SESSION_COOKIE } from "@/server/auth/session";

// There is deliberately no `matcher`: the gate sees every request, and the short
// allowlist in gate.ts is the only way past it.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await isValidSession(readAuthConfig(), token)) return NextResponse.next();

  if (isApiPath(pathname)) {
    return NextResponse.json<ApiErrorResponse>(
      { error: { code: "unauthorized", message: "Enter your passcode first.", retryable: false } },
      { status: 401 },
    );
  }

  const unlock = new URL("/unlock", request.url);
  if (pathname !== "/") unlock.searchParams.set("next", pathname + search);
  return NextResponse.redirect(unlock);
}
