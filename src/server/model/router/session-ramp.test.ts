import { describe, expect, it } from "vitest";
import {
  effectiveNarrationUsageStop,
  minUsageStop,
  readSessionRampConfig,
  sessionRampActive,
  type SessionRampConfig,
} from "./session-ramp";
import { chooseModelSlot } from "./slots";

const CONFIG: SessionRampConfig = {
  enabled: true,
  maxTurnNumber: 3,
  maxAgeMs: 20 * 60 * 1000,
  capStop: "saver",
};

const opened = new Date("2030-06-01T12:00:00.000Z");
const fiveMinutesLater = new Date("2030-06-01T12:05:00.000Z");
const halfHourLater = new Date("2030-06-01T12:30:00.000Z");

describe("readSessionRampConfig", () => {
  it("defaults to an enabled saver cap", () => {
    expect(readSessionRampConfig({})).toEqual({
      enabled: true,
      maxTurnNumber: 3,
      maxAgeMs: 20 * 60 * 1000,
      capStop: "saver",
    });
  });

  it("turns off when MODEL_SESSION_RAMP=off", () => {
    expect(readSessionRampConfig({ MODEL_SESSION_RAMP: "off" }).enabled).toBe(false);
  });

  it("reads overrides from the environment", () => {
    expect(
      readSessionRampConfig({
        MODEL_SESSION_RAMP_MAX_TURNS: "5",
        MODEL_SESSION_RAMP_MAX_AGE_MS: "600000",
        MODEL_SESSION_RAMP_CAP: "balanced",
      }),
    ).toMatchObject({ maxTurnNumber: 5, maxAgeMs: 600_000, capStop: "balanced" });
  });
});

describe("sessionRampActive", () => {
  it("stays on for early turns in a fresh visit", () => {
    expect(sessionRampActive(CONFIG, 2, opened, fiveMinutesLater)).toBe(true);
  });

  it("ends after the turn threshold", () => {
    expect(sessionRampActive(CONFIG, 4, opened, fiveMinutesLater)).toBe(false);
  });

  it("ends after the session age threshold", () => {
    expect(sessionRampActive(CONFIG, 1, opened, halfHourLater)).toBe(false);
  });
});

describe("effectiveNarrationUsageStop", () => {
  it("caps rich narration to saver during the ramp", () => {
    expect(
      effectiveNarrationUsageStop(CONFIG, {
        playerStop: "rich",
        turnNumber: 2,
        lastOpenedAt: opened,
        now: fiveMinutesLater,
      }),
    ).toBe("saver");
  });

  it("keeps the drawer stop once the ramp ends", () => {
    expect(
      effectiveNarrationUsageStop(CONFIG, {
        playerStop: "rich",
        turnNumber: 8,
        lastOpenedAt: opened,
        now: fiveMinutesLater,
      }),
    ).toBe("rich");
  });

  it("keeps the full stop for pivotal narration while the ramp is on", () => {
    expect(
      effectiveNarrationUsageStop(CONFIG, {
        playerStop: "rich",
        turnNumber: 1,
        lastOpenedAt: opened,
        isPivotal: true,
        now: fiveMinutesLater,
      }),
    ).toBe("rich");
  });

  it("keeps the full stop for Deep Scene and one-turn overrides", () => {
    expect(
      effectiveNarrationUsageStop(CONFIG, {
        playerStop: "max",
        turnNumber: 1,
        lastOpenedAt: opened,
        deepScene: true,
        now: fiveMinutesLater,
      }),
    ).toBe("max");
    expect(
      effectiveNarrationUsageStop(CONFIG, {
        playerStop: "max",
        turnNumber: 1,
        lastOpenedAt: opened,
        oneTurnOverride: true,
        now: fiveMinutesLater,
      }),
    ).toBe("max");
  });
});

describe("minUsageStop", () => {
  it("picks the lower tier", () => {
    expect(minUsageStop("rich", "saver")).toBe("saver");
    expect(minUsageStop("balanced", "rich")).toBe("balanced");
  });
});

describe("turn pipeline", () => {
  it("maps capped narration to the fast slot for the whole turn", () => {
    const usageStop = effectiveNarrationUsageStop(CONFIG, {
      playerStop: "rich",
      turnNumber: 2,
      lastOpenedAt: opened,
      now: fiveMinutesLater,
    });
    expect(
      chooseModelSlot("narration", {
        usageStop,
        sceneKind: "exploration",
        isPivotal: false,
      }),
    ).toBe("fast");
  });

  it("uses the full drawer stop for pivotal narration during the ramp", () => {
    const usageStop = effectiveNarrationUsageStop(CONFIG, {
      playerStop: "rich",
      turnNumber: 2,
      lastOpenedAt: opened,
      isPivotal: true,
      now: fiveMinutesLater,
    });
    expect(
      chooseModelSlot("narration", { usageStop, sceneKind: "exploration", isPivotal: true }),
    ).toBe("dialogue");
  });
});
