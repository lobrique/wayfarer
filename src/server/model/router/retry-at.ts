import "server-only";
import type { APICallError, StreamProviderError } from "ai";
import { z } from "zod";

/** Google's `google.rpc` error details. The body holds them; a stream error is the body's `error`. */
const googleDetailsSchema = z.object({
  details: z.array(
    z.looseObject({
      "@type": z.string(),
      retryDelay: z.string().optional(),
      violations: z.array(z.looseObject({ quotaId: z.string().optional() })).optional(),
    }),
  ),
});
const googleErrorSchema = z.union([
  z.object({ error: googleDetailsSchema }).transform(({ error }) => error.details),
  googleDetailsSchema.transform(({ details }) => details),
]);

/** When a rate limit ends, or undefined when the provider does not say. */
export function readRetryAt(
  error: APICallError | StreamProviderError,
  now = new Date(),
): Date | undefined {
  const details = googleErrorSchema.safeParse(error.data).data ?? [];
  // For a spent daily quota, Google can still suggest a delay of seconds. Believe the quota.
  const isDaily = details.some(({ violations }) =>
    violations?.some(({ quotaId }) => quotaId?.includes("PerDay")),
  );
  if (isDaily) return nextMidnightPacific(now);

  const delay = details.find(({ retryDelay }) => retryDelay)?.retryDelay;
  const header = "responseHeaders" in error ? error.responseHeaders?.["retry-after"] : undefined;
  return parseDelay(delay, now) ?? parseDelay(header, now);
}

/** Reads seconds, as in Google's `34.07s` and the `retry-after` header's `34`. */
function parseDelay(value: string | undefined, now: Date): Date | undefined {
  const seconds = /^(\d+(?:\.\d+)?)s?$/.exec(value ?? "")?.[1];
  return seconds === undefined ? undefined : new Date(now.getTime() + Number(seconds) * 1000);
}

const HOUR_MS = 3_600_000;
const pacificHour = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  hourCycle: "h23",
});

/** Google resets daily quotas at midnight Pacific. Stepping by hours handles daylight saving. */
function nextMidnightPacific(now: Date): Date {
  let time = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS + HOUR_MS;
  while (Number(pacificHour.format(time)) !== 0) time += HOUR_MS;
  return new Date(time);
}
