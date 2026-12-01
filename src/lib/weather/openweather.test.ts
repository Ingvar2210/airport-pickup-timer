import { describe, expect, it } from "vitest";
import { toCondition, toWeather } from "./openweather";

describe("toCondition", () => {
  it.each([
    [211, "thunderstorm"],
    [301, "drizzle"],
    [502, "rain"],
    [511, "rain"],
    [601, "snow"],
    [741, "fog"],
    [800, "clear"],
    [803, "clouds"],
    [999, "other"],
  ])("maps %i to %s", (code, expected) => {
    expect(toCondition(code)).toBe(expected);
  });
});

describe("toWeather", () => {
  it("maps an OpenWeatherMap response to our Weather type", () => {
    const weather = toWeather({
      weather: [{ id: 600, main: "Snow", description: "light snow" }],
      main: { temp: -1.94, humidity: 90 },
      wind: { speed: 11.3, deg: 120, gust: 16.5 },
      visibility: 3500,
      name: "Vogar",
    });
    expect(weather).toEqual({
      condition: "snow",
      description: "light snow",
      code: 600,
      temperatureC: -1.9,
      windMs: 11.3,
      gustMs: 16.5,
      visibilityM: 3500,
    });
  });

  it("allows a missing gust and visibility", () => {
    const weather = toWeather({
      weather: [{ id: 800, description: "clear sky" }],
      main: { temp: 4 },
      wind: { speed: 3 },
    });
    expect(weather.gustMs).toBeNull();
    expect(weather.visibilityM).toBeNull();
  });

  it("rejects an unexpected shape", () => {
    expect(() => toWeather({ cod: 401, message: "Invalid API key" })).toThrow();
  });
});
