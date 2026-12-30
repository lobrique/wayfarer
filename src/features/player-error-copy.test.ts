import { describe, expect, it } from "vitest";
import type { ApiErrorBody } from "@/contracts";
import {
  describePlayerError,
  formatPlayerErrorBrief,
  summarizePlayerError,
} from "./player-error-copy";

function body(
  partial: Partial<ApiErrorBody> & Pick<ApiErrorBody, "code" | "message">,
): ApiErrorBody {
  return { retryable: true, ...partial };
}

describe("describePlayerError", () => {
  it("maps stale turns", () => {
    const copy = describePlayerError(
      body({ code: "stale_turn", message: "That turn has passed." }),
    );
    expect(copy.headline).toMatch(/already happened/i);
    expect(copy.tryThis).toMatch(/reload/i);
    expect(copy.details).toContain("stale_turn");
  });

  it("maps generic internal to migrate hint", () => {
    const copy = describePlayerError(
      body({ code: "internal", message: "Something went wrong. Try again." }),
    );
    expect(copy.headline).toMatch(/server/i);
    expect(copy.tryThis).toMatch(/pnpm sync/i);
  });

  it("maps connection drop copy", () => {
    const copy = describePlayerError(
      body({
        code: "internal",
        message: "The connection dropped. Try your action again.",
      }),
    );
    expect(copy.headline).toMatch(/connection/i);
    expect(copy.tryThis).toMatch(/wi/i);
  });

  it("maps masked model errors", () => {
    const copy = describePlayerError(
      body({ code: "model_unavailable", message: "The storyteller could not answer. Try again." }),
    );
    expect(copy.headline).toMatch(/storyteller/i);
    expect(copy.details).toContain("model_unavailable");
  });

  it("maps ollama reachability from dev message", () => {
    const copy = describePlayerError(
      body({
        code: "model_unavailable",
        message: "Ollama is unreachable at http://127.0.0.1:11434.",
        retryable: true,
      }),
    );
    expect(copy.headline).toMatch(/not reachable/i);
    expect(copy.tryThis).toMatch(/ollama/i);
  });

  it("maps model rate limits with retry time", () => {
    const retryAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const copy = describePlayerError(
      body({
        code: "model_rate_limited",
        message: "The storyteller has reached its limit. Try again in 5 minutes.",
        retryable: true,
        retryAt,
      }),
    );
    expect(copy.headline).toMatch(/limit/i);
    expect(copy.details).toContain(retryAt);
  });

  it("maps unauthorized", () => {
    const copy = describePlayerError(
      body({ code: "unauthorized", message: "Enter your passcode first.", retryable: false }),
    );
    expect(copy.tryThis).toMatch(/unlock/i);
  });

  it("keeps field validation message in tryThis", () => {
    const copy = describePlayerError(
      body({
        code: "invalid_request",
        message: "title: String must contain at least 1 character(s)",
      }),
    );
    expect(copy.tryThis).toContain("title:");
  });
});

describe("formatPlayerErrorBrief", () => {
  it("joins headline and tryThis", () => {
    const text = formatPlayerErrorBrief(
      body({ code: "world_ended", message: "This story has ended.", retryable: false }),
    );
    expect(text).toMatch(/ended/i);
    expect(text).toMatch(/library/i);
  });
});

describe("summarizePlayerError", () => {
  it("prefixes context", () => {
    expect(
      summarizePlayerError(body({ code: "stale_turn", message: "That turn has passed." }), "Turn"),
    ).toBe("Turn: That turn already happened");
  });
});
