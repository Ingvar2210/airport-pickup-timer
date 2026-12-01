import { describe, expect, it } from "vitest";
import { normalizeFlightNumber } from "./flightNumber";

describe("normalizeFlightNumber", () => {
  it.each([
    ["FI615", "FI615"],
    ["fi615", "FI615"],
    [" fi 615 ", "FI615"],
    ["FI0615", "FI615"],
    ["W61234", "W61234"],
    ["U21A", "U21A"],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeFlightNumber(input)).toBe(expected);
  });

  it.each(["", "FI", "615", "FI12345", "F!615", "FI615AB"])(
    "rejects %j",
    (input) => {
      expect(normalizeFlightNumber(input)).toBeNull();
    },
  );
});
