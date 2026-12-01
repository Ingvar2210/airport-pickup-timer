import { describe, expect, it } from "vitest";
import { weatherDelay, withWeatherBuffer } from "./delay";
import type { Weather } from "./types";

const calm: Weather = {
  condition: "clear",
  description: "clear sky",
  code: 800,
  temperatureC: 5,
  windMs: 4,
  gustMs: 6,
  visibilityM: 10000,
};

describe("weatherDelay", () => {
  it("adds nothing in calm, clear weather", () => {
    expect(weatherDelay(calm)).toEqual({ extraPercent: 0, reasons: [] });
  });

  it("adds 25% for snow", () => {
    const delay = weatherDelay({ ...calm, condition: "snow", code: 600, temperatureC: -1 });
    expect(delay).toEqual({ extraPercent: 25, reasons: ["Snow on the road"] });
  });

  it("warns about ice when it rains below freezing", () => {
    const delay = weatherDelay({ ...calm, condition: "rain", code: 500, temperatureC: -1 });
    expect(delay.reasons).toEqual(["Risk of ice"]);
    expect(delay.extraPercent).toBe(20);
  });

  it("treats freezing rain (511) as ice even just above zero", () => {
    const delay = weatherDelay({ ...calm, condition: "rain", code: 511, temperatureC: 0.5 });
    expect(delay.reasons).toContain("Risk of ice");
  });

  it("uses gusts, not average wind, for wind warnings", () => {
    expect(weatherDelay({ ...calm, windMs: 10, gustMs: 16 }).reasons).toEqual(["Strong wind"]);
    expect(weatherDelay({ ...calm, windMs: 12, gustMs: 22 }).reasons).toEqual([
      "Very strong wind gusts",
    ]);
  });

  it("falls back to average wind when there is no gust value", () => {
    expect(weatherDelay({ ...calm, windMs: 21, gustMs: null }).extraPercent).toBe(15);
  });

  it("adds up several problems but never more than 50%", () => {
    const storm: Weather = {
      condition: "snow",
      description: "heavy snow",
      code: 602,
      temperatureC: -4,
      windMs: 18,
      gustMs: 27,
      visibilityM: 600,
    };
    const delay = weatherDelay(storm);
    expect(delay.reasons).toEqual(["Snow on the road", "Very strong wind gusts", "Low visibility"]);
    expect(delay.extraPercent).toBe(50); // 25 + 15 + 10
  });
});

describe("withWeatherBuffer", () => {
  it("adds the percentage and rounds up", () => {
    expect(withWeatherBuffer(45, { extraPercent: 0, reasons: [] })).toBe(45);
    expect(withWeatherBuffer(45, { extraPercent: 25, reasons: [] })).toBe(57); // 56.25 → 57
  });
});
