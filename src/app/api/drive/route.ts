import { NextResponse } from "next/server";
import { ApiError } from "@/lib/apiError";
import { planDrive } from "@/lib/drive/planDrive";
import type { DriveResponse } from "@/lib/drive/types";
import { isInIceland, parseLatLon } from "@/lib/places";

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

  try {
    const body: DriveResponse = { ok: true, ...(await planDrive(from)) };
    return NextResponse.json(body);
  } catch (error) {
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
}
