import type { Flight } from "./types";

/**
 * Made-up flights for development and demos, so we don't use up the
 * flight API's free calls. Times are relative to "now", so the countdowns
 * always show something sensible.
 *
 * Used when FLIGHT_API_KEY is empty, or FLIGHT_API_MOCK=1.
 *
 *   FI615   on time, lands in 75 min
 *   FI205   delayed 45 min
 *   FI451   landed 10 min ago
 *   SK595   scheduled, lands in 3 hours
 *   FI999   cancelled
 *
 * Each also works with its 3-letter airline code: ICE615, SAS595 and so on.
 */

const MINUTE = 60_000;

function at(now: number, minutes: number) {
  return new Date(now + minutes * MINUTE).toISOString();
}

/** The 3-letter (ICAO) code of each airline in the mock data, so "ICE615" works like "FI615". */
const ICAO_CODES: Record<string, string> = { FI: "ICE", SK: "SAS" };

function flight(overrides: {
  number: string;
  airline: string;
  status: Flight["status"];
  origin: Flight["origin"];
  arrival: Partial<Flight["arrival"]> & { scheduled: string };
}): Flight {
  const airlineCode = overrides.number.slice(0, 2);
  return {
    ...overrides,
    icaoNumber: `${ICAO_CODES[airlineCode]}${overrides.number.slice(2)}`,
    arrival: {
      iata: "KEF",
      airport: "Keflavik International",
      terminal: null,
      gate: null,
      baggage: null,
      estimated: null,
      actual: null,
      delayMinutes: null,
      ...overrides.arrival,
    },
  };
}

export function getMockFlight(number: string, now = Date.now()): Flight | null {
  const flights: Record<string, Flight> = {
    FI615: flight({
      number: "FI615",
      airline: "Icelandair",
      status: "active",
      origin: { iata: "JFK", airport: "John F Kennedy International" },
      arrival: { scheduled: at(now, 75), estimated: at(now, 75), gate: "D4" },
    }),
    FI205: flight({
      number: "FI205",
      airline: "Icelandair",
      status: "active",
      origin: { iata: "CPH", airport: "Copenhagen Kastrup" },
      arrival: {
        scheduled: at(now, 40),
        estimated: at(now, 85),
        delayMinutes: 45,
      },
    }),
    FI451: flight({
      number: "FI451",
      airline: "Icelandair",
      status: "landed",
      origin: { iata: "LHR", airport: "London Heathrow" },
      arrival: {
        scheduled: at(now, -20),
        estimated: at(now, -10),
        actual: at(now, -10),
        gate: "D7",
        baggage: "3",
      },
    }),
    SK595: flight({
      number: "SK595",
      airline: "SAS",
      status: "scheduled",
      origin: { iata: "OSL", airport: "Oslo Gardermoen" },
      arrival: { scheduled: at(now, 180) },
    }),
    FI999: flight({
      number: "FI999",
      airline: "Icelandair",
      status: "cancelled",
      origin: { iata: "AMS", airport: "Amsterdam Schiphol" },
      arrival: { scheduled: at(now, 120) },
    }),
  };

  // Look up by either code, like the live data: "FI615" or "ICE615".
  return Object.values(flights).find((f) => f.number === number || f.icaoNumber === number) ?? null;
}
