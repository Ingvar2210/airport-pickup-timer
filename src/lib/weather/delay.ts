import type { Weather, WeatherDelay } from "./types";

/**
 * How much longer the drive takes in this weather.
 *
 * Simple, explainable rules: each problem adds a percentage, and the total
 * is capped at 50%. The numbers are our own estimates for the Reykjanesbraut
 * road to KEF, not official figures. Change them here if user testing or
 * real drives show they are off.
 */

const MAX_EXTRA_PERCENT = 50;

type Rule = {
  applies: (weather: Weather) => boolean;
  percent: number;
  reason: string;
};

const isPrecipitation = (w: Weather) =>
  w.condition === "rain" || w.condition === "drizzle" || w.condition === "snow";

const RULES: Rule[] = [
  {
    applies: (w) => w.condition === "snow",
    percent: 25,
    reason: "Snow on the road",
  },
  {
    // Rain or drizzle at or below freezing can turn to ice. Code 511 is
    // "freezing rain" itself.
    applies: (w) =>
      w.code === 511 ||
      (w.temperatureC <= 0 && isPrecipitation(w) && w.condition !== "snow"),
    percent: 20,
    reason: "Risk of ice",
  },
  {
    applies: (w) => w.condition === "rain" && w.code >= 502 && w.code <= 531,
    percent: 10,
    reason: "Heavy rain",
  },
  {
    applies: (w) => w.condition === "thunderstorm",
    percent: 15,
    reason: "Thunderstorm",
  },
  {
    // Icelandic road warnings usually start around 20 m/s gusts.
    applies: (w) => (w.gustMs ?? w.windMs) >= 20,
    percent: 15,
    reason: "Very strong wind gusts",
  },
  {
    applies: (w) => {
      const gust = w.gustMs ?? w.windMs;
      return gust >= 15 && gust < 20;
    },
    percent: 5,
    reason: "Strong wind",
  },
  {
    applies: (w) => w.visibilityM !== null && w.visibilityM < 1000,
    percent: 10,
    reason: "Low visibility",
  },
];

export function weatherDelay(weather: Weather): WeatherDelay {
  const matching = RULES.filter((rule) => rule.applies(weather));
  const total = matching.reduce((sum, rule) => sum + rule.percent, 0);
  return {
    extraPercent: Math.min(total, MAX_EXTRA_PERCENT),
    reasons: matching.map((rule) => rule.reason),
  };
}

/** Drive minutes with the weather buffer added, rounded up. */
export function withWeatherBuffer(driveMinutes: number, delay: WeatherDelay): number {
  return Math.ceil(driveMinutes * (1 + delay.extraPercent / 100));
}
