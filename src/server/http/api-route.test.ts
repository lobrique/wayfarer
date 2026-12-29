import { globSync, readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiErrorResponseSchema, undoRequestSchema } from "@/contracts";
import { createSessionToken, SESSION_COOKIE } from "@/server/auth/session";
import { ModelError } from "@/server/model/provider";
import { ApiError, apiRoute, readJson, toApiErrorBody } from "./api-route";

const config = {
  passcode: crypto.randomUUID(),
  partnerPasscode: null,
  secret: crypto.randomUUID().repeat(2),
};
const context = { params: Promise.resolve({ worldId: "w1" }) };

async function request(body: string, signedIn = true) {
  const headers = new Headers();
  if (signedIn) headers.set("cookie", `${SESSION_COOKIE}=${await createSessionToken(config)}`);
  return new NextRequest("http://localhost/api/x", { method: "POST", headers, body });
}

async function errorOf(response: Response) {
  const { error } = apiErrorResponseSchema.parse(await response.json());
  return { status: response.status, ...error };
}

describe("apiRoute", () => {
  beforeEach(() => {
    vi.stubEnv("WAYFARER_PASSCODE", config.passcode);
    vi.stubEnv("SESSION_SECRET", config.secret);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("passes parsed input and params to the handler", async () => {
    const route = apiRoute<{ worldId: string }>(async (req, { worldId }) =>
      Response.json({ worldId, ...(await readJson(req, undoRequestSchema)) }),
    );
    const response = await route(await request('{"turnNumber":2}'), context);
    expect(await response.json()).toEqual({ worldId: "w1", turnNumber: 2 });
  });

  it("refuses without a session, before the handler runs", async () => {
    const handler = vi.fn();
    const response = await apiRoute(handler)(await request("{}", false), {
      params: Promise.resolve({}),
    });
    expect(await errorOf(response)).toMatchObject({ status: 401, code: "unauthorized" });
    expect(handler).not.toHaveBeenCalled();
  });

  it.each(["not json", "{}", '{"turnNumber":-1}'])("answers 400 to %s", async (body) => {
    const route = apiRoute(async (req) => Response.json(await readJson(req, undoRequestSchema)));
    const response = await route(await request(body), { params: Promise.resolve({}) });
    expect(await errorOf(response)).toMatchObject({ status: 400, code: "invalid_request" });
  });

  it.each([
    [new ApiError("stale_turn", "That turn has passed."), 409, "stale_turn"],
    [new ModelError("rate_limited", "429 for account 123"), 503, "model_rate_limited"],
    [new Error("connection to db.internal refused"), 500, "internal"],
  ])("maps %s without leaking internals", async (thrown, status, code) => {
    const route = apiRoute(async () => {
      throw thrown;
    });
    const error = await errorOf(await route(await request("{}"), { params: Promise.resolve({}) }));
    expect(error).toMatchObject({ status, code });
    expect(error.message).not.toMatch(/account 123|db\.internal/);
  });

  it("passes safe ModelError text in development for local setup failures", () => {
    vi.stubEnv("NODE_ENV", "development");
    const message =
      "Ollama is unreachable at http://127.0.0.1:11434. Start it with `ollama serve`, or set OLLAMA_BASE_URL.";
    expect(toApiErrorBody(new ModelError("unavailable", message))).toEqual({
      code: "model_unavailable",
      message,
      retryable: true,
    });
    expect(
      toApiErrorBody(new ModelError("misconfigured", "OLLAMA_MODEL_FAST is not set.")),
    ).toEqual({
      code: "model_unavailable",
      message: "OLLAMA_MODEL_FAST is not set.",
      retryable: false,
    });
    expect(
      toApiErrorBody(new ModelError("invalid_output", "action_check returned invalid JSON.")),
    ).toEqual({
      code: "model_unavailable",
      message: "action_check returned invalid JSON.",
      retryable: true,
    });
  });

  it("keeps model errors generic in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(
      toApiErrorBody(
        new ModelError("unavailable", "Ollama is unreachable at http://127.0.0.1:11434."),
      ),
    ).toEqual({
      code: "model_unavailable",
      message: "The storyteller could not answer. Try again.",
      retryable: true,
    });
  });

  it.each([
    [undefined, "Try again later."],
    [20, "Try again in a minute."],
    [61, "Try again in 2 minutes."],
    [3600, "Try again in about 1 hour."],
    [5 * 3600 + 1, "Try again in about 6 hours."],
  ])("says when a rate limit ends, %s seconds away", (seconds, wait) => {
    vi.useFakeTimers({ now: new Date("2026-01-15T12:00:00Z") });
    try {
      const retryAt = seconds === undefined ? undefined : new Date(Date.now() + seconds * 1000);
      expect(toApiErrorBody(new ModelError("rate_limited", "429", { retryAt }))).toEqual({
        code: "model_rate_limited",
        message: `The storyteller has reached its limit. ${wait}`,
        retryable: true,
        retryAt: retryAt?.toISOString(),
      });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("route handlers", () => {
  const files = globSync("src/app/api/**/route.ts").filter(
    (file) => !file.includes("api/unlock/") && !file.includes("api/sign-out/"),
  );

  it("all go through apiRoute", () => {
    const unwrapped = files.filter((file) => {
      const source = readFileSync(file, "utf8");
      const methods =
        source.match(/export .*\b(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b.*/g) ?? [];
      return methods.length === 0 || methods.some((line) => !line.includes("= apiRoute"));
    });
    expect(unwrapped).toEqual([]);
  });
});
