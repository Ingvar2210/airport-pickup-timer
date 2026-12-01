import { describe, expect, it } from "vitest";
import { isIcaoFlightNumber, normalizeFlightNumber } from "./flightNumber";

describe("normalizeFlightNumber", () => {
  it.each([
    ["FI615", "FI615"],
    ["fi615", "FI615"],
    [" fi 615 ", "FI615"],
    ["FI0615", "FI615"],
    ["W61234", "W61234"],
    ["U21A", "U21A"],
    // Foreign airlines are often written with their 3-letter (ICAO) code.
    ["EZY3315", "EZY3315"],
    ["ezy 3315", "EZY3315"],
    ["WZZ 2571", "WZZ2571"],
    ["SAS0595", "SAS595"],
    ["4Y1358", "4Y1358"],
    ["D0 3998", "D03998"],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeFlightNumber(input)).toBe(expected);
  });

  it.each(["", "FI", "615", "FI12345", "F!615", "FI615AB", "EZYJ3315", "EZY"])(
    "rejects %j",
    (input) => {
      expect(normalizeFlightNumber(input)).toBeNull();
    },
  );
});

describe("isIcaoFlightNumber", () => {
  it("tells 3-letter codes from 2-character codes", () => {
    expect(isIcaoFlightNumber("EZY3315")).toBe(true);
    expect(isIcaoFlightNumber("U23315")).toBe(false);
    expect(isIcaoFlightNumber("FI615")).toBe(false);
    expect(isIcaoFlightNumber("4Y1358")).toBe(false);
  });
});
