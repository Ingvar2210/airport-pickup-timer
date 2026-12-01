import "server-only";
import { z } from "zod";
import { ApiError, fetchJson } from "@/lib/apiError";
import type { LatLon } from "@/lib/places";
import type { DriveTime } from "./types";

/**
 * Mapbox Directions API, "driving-traffic" profile: drive time that
 * includes current traffic. https://docs.mapbox.com/api/navigation/directions/
 */

const responseSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        duration: z.number(), // seconds
        distance: z.number(), // metres
      }),
    )
    .optional(),
});

export function toDriveTime(body: unknown): DriveTime {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError("upstream_error", "Mapbox response had an unexpected shape.");
  }
  const route = parsed.data.routes?.[0];
  if (parsed.data.code !== "Ok" || !route) {
    throw new ApiError("upstream_error", `Mapbox could not find a route (${parsed.data.code}).`);
  }
  return {
    durationMinutes: Math.round(route.duration / 60),
    distanceKm: Math.round(route.distance / 100) / 10,
  };
}

export async function fetchDriveTimeFromMapbox(from: LatLon, to: LatLon): Promise<DriveTime> {
  const token = process.env.MAPBOX_TOKEN;
  if (!token) {
    throw new ApiError("upstream_error", "MAPBOX_TOKEN is not set.");
  }

  // Mapbox wants "lon,lat;lon,lat", not lat first.
  const coordinates = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const url = new URL(
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}`,
  );
  url.searchParams.set("access_token", token);
  url.searchParams.set("overview", "false");

  return toDriveTime(await fetchJson(url, "Mapbox"));
}
