import { describe, expect, it } from "vitest";
import { choiceFromGenerated } from "./normalize-choice";

describe("choiceFromGenerated", () => {
  it("drops empty riskReason", () => {
    expect(choiceFromGenerated("1", { text: "Wait.", isRisky: false, riskReason: "  " })).toEqual({
      id: "1",
      text: "Wait.",
      isRisky: false,
    });
  });

  it("keeps trimmed in-world riskReason", () => {
    expect(
      choiceFromGenerated("2", {
        text: "Leap.",
        isRisky: true,
        riskReason: "  The guard will hear you. ",
      }),
    ).toEqual({
      id: "2",
      text: "Leap.",
      isRisky: true,
      riskReason: "The guard will hear you.",
    });
  });
});
