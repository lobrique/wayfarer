import { describe, expect, it } from "vitest";
import { formatCreationElapsed } from "./creation-progress";

describe("formatCreationElapsed", () => {
  it("formats seconds as m:ss", () => {
    expect(formatCreationElapsed(0)).toBe("0:00");
    expect(formatCreationElapsed(59)).toBe("0:59");
    expect(formatCreationElapsed(60)).toBe("1:00");
    expect(formatCreationElapsed(125)).toBe("2:05");
  });
});
