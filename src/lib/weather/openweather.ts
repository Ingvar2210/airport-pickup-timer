import "server-only";
import { z } from "zod";
import { ApiError, fetchJson } from "@/lib/apiError";
import type { LatLon } from "@/lib/places";
import type { Weather, WeatherCondition } from "./types";

/**
 * OpenWeatherMap current weather: https://openweathermap.org/current
 */

const responseSchema = z.object({
  weather: z
    .array(z.object({ id: z.number(), description: z.string() }))
    .min(1),
  main: z.object({ temp: z.number() }),
  wind: z.object({ speed: z.number(), gust: z.number().optional() }),
  visibility: z.number().optional(),
});

/** Groups OpenWeatherMap's condition codes into our conditions. */
export function toCondition(code: number): WeatherCondition {
  if (code >= 200 && code < 300) return "thunderstorm";
  if (code >= 300 && code < 400) return "drizzle";
  if (code >= 500 && code < 600) return "rain";
  if (code >= 600 && code < 700) return "snow";
  if (code >= 700 && code < 800) return "fog";
  if (code === 800) return "clear";
  if (code > 800 && code < 900) return "clouds";
  return "other";
}

export function toWeather(body: unknown): Weather {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError("upstream_error", "OpenWeatherMap response had an unexpected shape.");
  }
  const { weather, main, wind, visibility } = parsed.data;
  return {
    condition: toCondition(weather[0].id),
    description: weather[0].description,
    code: weather[0].id,
    temperatureC: Math.round(main.temp * 10) / 10,
    windMs: wind.speed,
    gustMs: wind.gust ?? null,
    visibilityM: visibility ?? null,
  };
}

export async function fetchWeatherFromOpenWeather(at: LatLon): Promise<Weather> {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) {
    throw new ApiError("upstream_error", "OPENWEATHER_API_KEY is not set.");
  }

  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.searchParams.set("lat", String(at.lat));
  url.searchParams.set("lon", String(at.lon));
  url.searchParams.set("units", "metric");
  url.searchParams.set("appid", key);

  return toWeather(await fetchJson(url, "OpenWeatherMap"));
}
