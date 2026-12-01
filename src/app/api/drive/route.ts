import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiError";
import { getDriveTime } from "@/lib/drive/getDriveTime";
import type { DriveResponse } from "@/lib/drive/types";
import { KEF, type LatLon, isInIceland, parseLatLon } from "@/lib/places";
import { weatherDelay, withWeatherBuffer } from "@/lib/weather/delay";
import { getWeather } from "@/lib/weather/getWeather";
import type { Weather, WeatherDelay } from "@/lib/weather/types";

/**
 * GET /api/drive?lat=64.1466&lon=-21.9426
 *
 * Drive time from the driver's location to KEF with traffic (Mapbox),
 * plus the weather along the way (OpenWeatherMap) and the extra time it
 * adds. If the weather API fails we still return the drive time, without
 * a weather buffer, and say so in `warnings`.
 */

type ErrorBody = Extract<DriveResponse, { ok: false }>;

function errorResponse(error: ErrorBody["error"], message: string, status: number) {
  const body: ErrorBody = { ok: false, error, message };
  return NextResponse.json(body, { status });
}

/** Weather is checked halfway along the drive, where the road is most exposed. */
function midpoint(a: LatLon, b: LatLon): LatLon {
  return { lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = parseLatLon(searchParams.get("lat"), searchParams.get("lon"));
  if (!from) {
    return errorResponse("invalid_location", "We need a valid location to plan the drive.", 400);
  }
  if (!isInIceland(from)) {
    return errorResponse(
      "outside_iceland",
      "Drives can only start in Iceland. Check that your location is right.",
      400,
    );
  }

  // Ask both services at the same time.
  const [driveResult, weatherResult] = await Promise.allSettled([
    getDriveTime(from, KEF),
    getWeather(midpoint(from, KEF)),
  ]);

  if (driveResult.status === "rejected") {
    const error = driveResult.reason;
    if (error instanceof ApiError && error.code === "rate_limited") {
      return errorResponse(
        "rate_limited",
        "Traffic data is busy right now. Please try again in a few minutes.",
        429,
      );
    }
    if (!(error instanceof ApiError)) console.error("Unexpected error in /api/drive:", error);
    return errorResponse("upstream_error", "We couldn't get the drive time right now.", 502);
  }

  const { drive, source: driveSource } = driveResult.value;
  const warnings: "weather_unavailable"[] = [];
  let weather: (Weather & { source: "live" | "mock" }) | null = null;
  let delay: WeatherDelay = { extraPercent: 0, reasons: [] };

  if (weatherResult.status === "fulfilled") {
    weather = { ...weatherResult.value.weather, source: weatherResult.value.source };
    delay = weatherDelay(weatherResult.value.weather);
  } else {
    warnings.push("weather_unavailable");
  }

  const body: DriveResponse = {
    ok: true,
    drive: { ...drive, source: driveSource },
    weather,
    weatherDelay: delay,
    adjustedDurationMinutes: withWeatherBuffer(drive.durationMinutes, delay),
    warnings,
  };
  return NextResponse.json(body);
}
