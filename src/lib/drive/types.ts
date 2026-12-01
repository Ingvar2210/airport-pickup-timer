import type { Weather, WeatherDelay } from "@/lib/weather/types";

export type DriveTime = {
  /** Drive time with current traffic, in whole minutes. */
  durationMinutes: number;
  /** Road distance in km, one decimal. */
  distanceKm: number;
};

/** What GET /api/drive returns. */
export type DriveResponse =
  | {
      ok: true;
      drive: DriveTime & { source: "live" | "mock" };
      weather: (Weather & { source: "live" | "mock" }) | null;
      weatherDelay: WeatherDelay;
      /** Drive time with the weather buffer added. */
      adjustedDurationMinutes: number;
      warnings: "weather_unavailable"[];
    }
  | {
      ok: false;
      error: "invalid_location" | "outside_iceland" | "rate_limited" | "upstream_error";
      message: string;
    };
