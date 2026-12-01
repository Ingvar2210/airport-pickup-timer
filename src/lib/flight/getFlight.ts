import "server-only";
import { createCache } from "@/lib/cache";
import { fetchFlightFromAviationstack } from "./aviationstack";
import { getMockFlight } from "./mock";
import type { Flight } from "./types";

/**
 * The one function the rest of the app calls to get a flight.
 * It decides between mock and live data, and puts the cache in front of
 * every live call.
 */

const DEFAULT_TTL_SECONDS = 10 * 60;

function ttlMs() {
  const seconds = Number(process.env.FLIGHT_CACHE_TTL_SECONDS);
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_TTL_SECONDS) * 1000;
}

// `null` (flight not found) is cached too, so typing a wrong number again
// doesn't cost another API call.
const flightCache = createCache<Flight | null>({ ttlMs: ttlMs() });

export function usingMockData() {
  return !process.env.FLIGHT_API_KEY || process.env.FLIGHT_API_MOCK === "1";
}

export async function getFlight(number: string): Promise<{
  flight: Flight | null;
  source: "live" | "mock";
  fetchedAt: Date;
}> {
  if (usingMockData()) {
    return { flight: getMockFlight(number), source: "mock", fetchedAt: new Date() };
  }

  const result = await flightCache.getOrLoad(number, () =>
    fetchFlightFromAviationstack(number),
  );
  return { flight: result.value, source: "live", fetchedAt: new Date(result.fetchedAt) };
}

/** For tests only. */
export function clearFlightCache() {
  flightCache.clear();
}
