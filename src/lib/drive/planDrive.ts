import "server-only";
import { KEF, type LatLon } from "@/lib/places";
import { weatherDelay, withWeatherBuffer } from "@/lib/weather/delay";
import { getWeather } from "@/lib/weather/getWeather";
import type { WeatherDelay } from "@/lib/weather/types";
import { getDriveTime } from "./getDriveTime";
import type { DriveResponse } from "./types";

export type DrivePlan = Omit<Extract<DriveResponse, { ok: true }>, "ok">;

/** Weather is checked halfway along the drive, where the road is most exposed. */
function midpoint(a: LatLon, b: LatLon): LatLon {
  return { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 };
}

/**
 * The drive to KEF with traffic, plus the extra time the weather adds.
 * Used by GET /api/drive and by the MCP server. Throws an ApiError if the
 * drive time can't be found. Without weather we still return the drive.
 */
export async function planDrive(from: LatLon): Promise<DrivePlan> {
  // Ask both services at the same time.
  const [driveResult, weatherResult] = await Promise.allSettled([
    getDriveTime(from, KEF),
    getWeather(midpoint(from, KEF)),
  ]);
  if (driveResult.status === "rejected") throw driveResult.reason;

  const { drive, source } = driveResult.value;
  const found = weatherResult.status === "fulfilled" ? weatherResult.value : null;
  const delay: WeatherDelay = found ? weatherDelay(found.weather) : { extraPercent: 0, reasons: [] };

  return {
    drive: { ...drive, source },
    weather: found ? { ...found.weather, source: found.source } : null,
    weatherDelay: delay,
    adjustedDurationMinutes: withWeatherBuffer(drive.durationMinutes, delay),
    warnings: found ? [] : ["weather_unavailable"],
  };
}
