/**
 * Places and distances.
 *
 * Coordinates are { lat, lon } everywhere in our code. Careful: Mapbox
 * wants them the other way round ("lon,lat") in its URLs.
 */

export type LatLon = { lat: number; lon: number };

/** Keflavík International Airport, at the terminal building. */
export const KEF: LatLon = { lat: 63.985, lon: -22.6056 };

/** A box around Iceland. We only plan drives that start inside it. */
const ICELAND = { minLat: 63.2, maxLat: 66.6, minLon: -24.6, maxLon: -13.4 };

export function isInIceland({ lat, lon }: LatLon): boolean {
  return (
    lat >= ICELAND.minLat &&
    lat <= ICELAND.maxLat &&
    lon >= ICELAND.minLon &&
    lon <= ICELAND.maxLon
  );
}

/** Reads "64.1466" and "-21.9426" from a query string. Returns null if invalid. */
export function parseLatLon(lat: string | null, lon: string | null): LatLon | null {
  if (lat === null || lon === null || lat.trim() === "" || lon.trim() === "") {
    return null;
  }
  const point = { lat: Number(lat), lon: Number(lon) };
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return null;
  if (Math.abs(point.lat) > 90 || Math.abs(point.lon) > 180) return null;
  return point;
}

/** Straight-line distance in km (the haversine formula). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * A cache key that treats nearby points as the same place, so two people
 * in the same street share one API call. 3 decimals ≈ 100 m.
 */
export function roundedKey({ lat, lon }: LatLon, decimals = 3): string {
  return `${lat.toFixed(decimals)},${lon.toFixed(decimals)}`;
}
