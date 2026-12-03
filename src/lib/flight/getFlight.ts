import "server-only";
import { createCache } from "@/lib/cache";
import { shouldUseMock } from "@/lib/mockMode";
import { toIataNumber } from "./airlines";
import { closestKefFlight, fetchFlightFromAviationstack, fetchKefArrivals } from "./aviationstack";
import { fetchKefFeed } from "./kefairport";
import { getMockFlight } from "./mock";
import type { Flight, FlightProvider } from "./types";

/**
 * The one function the rest of the app calls to get a flight.
 *
 * 1. The airport's own feed gives the times and status. It is the freshest.
 * 2. AviationStack's list adds what the feed lacks: gate, belt, airline.
 * 3. If the feed is down, or the flight isn't in it, AviationStack is used alone.
 *
 * Mock data only while developing and in tests (see mockMode.ts).
 * Set KEF_FEED=off to stop using the airport's feed.
 */

// We told the airport we read their data at most once every 2 minutes.
const FEED_TTL_MS = 2 * 60 * 1000;
const DEFAULT_TTL_SECONDS = 15 * 60;

function ttlMs() {
  const seconds = Number(process.env.FLIGHT_CACHE_TTL_SECONDS);
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_TTL_SECONDS) * 1000;
}

const feedCache = createCache<Flight[]>({ ttlMs: FEED_TTL_MS, shared: "kef-feed" });
const arrivalsCache = createCache<Flight[]>({ ttlMs: ttlMs(), shared: "kef-arrivals" });

// `null` (flight not found) is cached too, so typing a wrong number again
// doesn't cost another API call.
const flightCache = createCache<Flight | null>({ ttlMs: ttlMs(), shared: "flight" });

export function usingMockData() {
  return shouldUseMock(process.env.FLIGHT_API_KEY, process.env.FLIGHT_API_MOCK);
}

type FlightResult = {
  flight: Flight | null;
  source: "live" | "mock";
  provider: FlightProvider;
  fetchedAt: Date;
};

/** The airport's feed, or null when it is down or switched off. */
async function loadFeed() {
  if (process.env.KEF_FEED === "off") return null;
  try {
    return await feedCache.getOrLoad("all", fetchKefFeed);
  } catch {
    console.error("KEF feed unavailable, using AviationStack only.");
    return null;
  }
}

/**
 * AviationStack's list. When the call fails we remember an empty list, so a
 * used-up quota isn't asked again for every visitor.
 */
function loadArrivals() {
  return arrivalsCache.getOrLoad("all", () => fetchKefArrivals().catch(() => []));
}

/** The flights in a list with this number, in either code: U23315 or EZY3315. */
function withNumber(flights: Flight[], number: string) {
  return flights.filter(
    (flight) => flight.icaoNumber === number || toIataNumber(flight.number) === toIataNumber(number),
  );
}

/** Times come from the airport's feed, the missing details from AviationStack. */
export function addDetails(flight: Flight, candidates: Flight[]): Flight {
  // The same number flies every day, so only use details from the same flight.
  const details = candidates.find(
    (other) =>
      other.arrival.iata === "KEF" &&
      Math.abs(Date.parse(other.arrival.scheduled) - Date.parse(flight.arrival.scheduled)) < 6 * 60 * 60 * 1000,
  );
  if (!details) return flight;
  return {
    ...flight,
    icaoNumber: flight.icaoNumber ?? details.icaoNumber,
    airline: flight.airline ?? details.airline,
    // The feed doesn't say when a plane takes off. AviationStack does.
    status: flight.status === "scheduled" && details.status === "active" ? "active" : flight.status,
    origin: { iata: details.origin.iata, airport: flight.origin.airport ?? details.origin.airport },
    arrival: {
      ...flight.arrival,
      terminal: details.arrival.terminal,
      gate: details.arrival.gate,
      baggage: details.arrival.baggage,
    },
  };
}

export async function getFlight(number: string): Promise<FlightResult> {
  if (usingMockData()) {
    return { flight: getMockFlight(number), source: "mock", provider: "mock", fetchedAt: new Date() };
  }

  const [feed, arrivals] = await Promise.all([loadFeed(), loadArrivals()]);
  const inArrivals = withNumber(arrivals.value, number);

  const inFeed = feed && closestKefFlight(withNumber(feed.value, number));
  if (feed && inFeed) {
    return {
      flight: addDetails(inFeed, inArrivals),
      source: "live",
      provider: "kef",
      fetchedAt: new Date(feed.fetchedAt),
    };
  }

  const fromList = closestKefFlight(inArrivals);
  if (fromList) {
    return { flight: fromList, source: "live", provider: "aviationstack", fetchedAt: new Date(arrivals.fetchedAt) };
  }

  const single = await flightCache.getOrLoad(number, () => fetchFlightFromAviationstack(number));
  return {
    flight: single.value,
    source: "live",
    provider: "aviationstack",
    fetchedAt: new Date(single.fetchedAt),
  };
}

/** For tests only. */
export function clearFlightCache() {
  feedCache.clear();
  arrivalsCache.clear();
  flightCache.clear();
}
