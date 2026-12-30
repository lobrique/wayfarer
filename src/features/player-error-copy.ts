import type { ApiErrorBody } from "@/contracts";

export type PlayerErrorCopy = {
  /** Short title in plain English. */
  headline: string;
  /** One concrete next step for the player. */
  tryThis: string;
  /** Technical detail for the Details toggle (code, server message, retryAt). */
  details: string;
};

const GENERIC_INTERNAL = "Something went wrong. Try again.";
const GENERIC_MODEL = "The storyteller could not answer. Try again.";

const CONNECTION_MESSAGES = new Set([
  "The connection dropped. Try your action again.",
  "The connection dropped. Your world may still be on its way, so try again and we will pick it up.",
  "Wayfarer could not be reached. Check your connection.",
]);

/** Maps an API error body to player-friendly copy. Pure; safe on server and client. */
export function describePlayerError(error: ApiErrorBody): PlayerErrorCopy {
  const details = buildDetails(error);
  switch (error.code) {
    case "unauthorized":
      return {
        headline: "Passcode required",
        tryThis: "Unlock Wayfarer, then try again.",
        details,
      };
    case "stale_turn":
      return {
        headline: "That turn already happened",
        tryThis: "Reload if the story looks out of date, then continue from the latest scene.",
        details,
      };
    case "not_found":
      return {
        headline: "This world is gone",
        tryThis: "Go back to your library and open another story.",
        details,
      };
    case "world_ended":
      return {
        headline: "This story has ended",
        tryThis: "Start a new world from the library if you want to keep playing.",
        details,
      };
    case "edit_conflict":
      return {
        headline: "Your edit is out of date",
        tryThis: "Reload to fetch the latest text, then save again.",
        details,
      };
    case "model_rate_limited":
      return {
        headline: "Storyteller limit reached",
        tryThis: rateLimitedTryThis(error),
        details,
      };
    case "invalid_request":
      return describeInvalidRequest(error, details);
    case "model_unavailable":
      return describeModelUnavailable(error, details);
    case "internal":
      return describeInternal(error, details);
    default:
      return {
        headline: "Something went wrong",
        tryThis: error.retryable ? "Try again." : "Reload the page, then try again.",
        details,
      };
  }
}

/** One line for tight surfaces (field errors). */
export function formatPlayerErrorBrief(error: ApiErrorBody): string {
  const { headline, tryThis } = describePlayerError(error);
  return `${headline} ${tryThis}`;
}

/** Plain summary for the Codex issue log. */
export function summarizePlayerError(error: ApiErrorBody, context?: string): string {
  const { headline } = describePlayerError(error);
  return context ? `${context}: ${headline}` : headline;
}

function buildDetails(error: ApiErrorBody): string {
  const lines = [`code: ${error.code}`, `message: ${error.message}`];
  if (error.retryAt) lines.push(`retryAt: ${error.retryAt}`);
  return lines.join("\n");
}

function rateLimitedTryThis(error: ApiErrorBody): string {
  if (error.message.includes("minute") || error.message.includes("hour")) return error.message;
  if (error.retryAt) {
    const when = formatRetryHint(error.retryAt);
    return when ? `Try again ${when}.` : "Wait a bit, then try again.";
  }
  return "Wait a bit, then try again.";
}

function formatRetryHint(retryAt: string): string | null {
  const at = Date.parse(retryAt);
  if (Number.isNaN(at)) return null;
  const minutes = Math.ceil((at - Date.now()) / 60_000);
  if (minutes <= 1) return "in about a minute";
  if (minutes < 60) return `in about ${minutes} minutes`;
  try {
    return `after ${new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
  } catch {
    return null;
  }
}

function describeInvalidRequest(error: ApiErrorBody, details: string): PlayerErrorCopy {
  const message = error.message;
  const lower = message.toLowerCase();
  if (lower.includes("title") && (lower.includes("taken") || lower.includes("unique"))) {
    return {
      headline: "That title is already in use",
      tryThis: "Pick a different world title and try again.",
      details,
    };
  }
  if (message === "That choice is no longer on screen.") {
    return {
      headline: "That choice expired",
      tryThis: "Reload and pick from the choices on screen now.",
      details,
    };
  }
  if (message === "Only the latest turn can be undone in this world.") {
    return {
      headline: "Cannot rewind that far",
      tryThis: "Undo only the most recent turn in this story mode.",
      details,
    };
  }
  if (message === "Enter your passcode first.") {
    return describePlayerError({ ...error, code: "unauthorized" });
  }
  const fieldLike = message.includes(": ");
  return {
    headline: fieldLike ? "Check the highlighted field" : "That request was not accepted",
    tryThis: message.length <= 140 ? message : "Fix the highlighted fields and try again.",
    details,
  };
}

function describeModelUnavailable(error: ApiErrorBody, details: string): PlayerErrorCopy {
  const message = error.message;
  const lower = message.toLowerCase();

  if (message === GENERIC_MODEL) {
    return {
      headline: "The storyteller could not answer",
      tryThis: "Wait a moment and try again. On slow hardware the first try can take a while.",
      details,
    };
  }

  if (
    lower.includes("ollama") ||
    lower.includes("127.0.0.1:11434") ||
    lower.includes(":11434") ||
    lower.includes("econnrefused")
  ) {
    return {
      headline: "Storyteller is not reachable",
      tryThis: "If you run Ollama locally, start it and confirm the model name, then try again.",
      details,
    };
  }

  if (
    lower.includes("misconfigured") ||
    message.includes(" is not set") ||
    lower.includes("needs ") ||
    lower.includes("cannot be sent to ollama")
  ) {
    return {
      headline: "Storyteller is not configured",
      tryThis: "Check model settings on the server, restart the app, then try again.",
      details,
    };
  }

  if (lower.includes("invalid_output") || lower.includes("does not fit the schema")) {
    return {
      headline: "The storyteller returned a garbled answer",
      tryThis:
        "Try the same action again. If it keeps failing, switch models or simplify your action.",
      details,
    };
  }

  if (lower.includes("declined to answer") || lower.includes("refused")) {
    return {
      headline: "The storyteller declined",
      tryThis: "Rephrase your action or try a different choice.",
      details,
    };
  }

  if (lower.includes("aborted")) {
    return {
      headline: "Request was cancelled",
      tryThis: "Try again when you are ready.",
      details,
    };
  }

  return {
    headline: "The storyteller hit a snag",
    tryThis: error.retryable
      ? "Try again in a moment."
      : "Check server logs or model setup, then try again.",
    details,
  };
}

function describeInternal(error: ApiErrorBody, details: string): PlayerErrorCopy {
  if (CONNECTION_MESSAGES.has(error.message)) {
    return {
      headline: "Connection dropped",
      tryThis: "Check Wi‑Fi or VPN, then try your action again.",
      details,
    };
  }

  if (error.message === GENERIC_INTERNAL) {
    return {
      headline: "Something went wrong on the server",
      tryThis:
        "If you develop locally: pull latest, run pnpm sync, restart the app, then try again.",
      details,
    };
  }

  if (error.message === "Could not pick a unique title. Try again.") {
    return {
      headline: "Could not pick a unique title",
      tryThis: "Change the world title slightly and create again.",
      details,
    };
  }

  if (error.message === "Could not load earlier scenes") {
    return {
      headline: "Could not load story history",
      tryThis: "Check your connection and open the Codex again.",
      details,
    };
  }

  return {
    headline: "Something went wrong",
    tryThis: error.retryable
      ? "Try again. If it keeps failing, reload the page."
      : "Reload the page.",
    details,
  };
}
