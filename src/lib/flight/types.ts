/**
 * Our own flight type. The rest of the app only uses this shape, never the
 * raw AviationStack response, so we could switch flight API in one place.
 *
 * All times are ISO 8601 strings in UTC. Iceland uses UTC all year, so
 * KEF local time and UTC are the same.
 */

export type FlightStatus =
  | "scheduled"
  | "active"
  | "landed"
  | "cancelled"
  | "incident"
  | "diverted"
  | "unknown";

export type Flight = {
  /** IATA flight number, for example "U23315" (or the ICAO one if the airline has no IATA code). */
  number: string;
  /** ICAO flight number, for example "EZY3315", when the API knows it. */
  icaoNumber: string | null;
  airline: string | null;
  status: FlightStatus;
  origin: {
    iata: string | null;
    airport: string | null;
  };
  arrival: {
    iata: string | null;
    airport: string | null;
    terminal: string | null;
    gate: string | null;
    baggage: string | null;
    scheduled: string;
    estimated: string | null;
    actual: string | null;
    delayMinutes: number | null;
  };
};

/** The best arrival time we know: actual, then estimated, then scheduled. */
export function bestArrivalTime(flight: Flight): string {
  return (
    flight.arrival.actual ?? flight.arrival.estimated ?? flight.arrival.scheduled
  );
}

/** Who the flight's times and status come from. */
export type FlightProvider = "kef" | "aviationstack" | "mock";

/** What GET /api/flight/[number] returns. */
export type FlightResponse =
  | {
      ok: true;
      flight: Flight;
      source: "live" | "mock";
      provider: FlightProvider;
      /** When the data was fetched from the flight API. */
      fetchedAt: string;
    }
  | {
      ok: false;
      error: FlightErrorCode;
      message: string;
    };

export type FlightErrorCode =
  | "invalid_number"
  | "not_found"
  | "not_to_kef"
  | "rate_limited"
  | "upstream_error";
