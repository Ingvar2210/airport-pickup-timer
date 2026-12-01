import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AviationstackFlight,
  fetchFlightFromAviationstack,
  pickFlight,
} from "./aviationstack";

const NOW = Date.parse("2026-12-01T12:00:00Z");

function raw(overrides: {
  arrivalIata?: string;
  scheduled?: string | null;
  status?: string;
}): AviationstackFlight {
  return {
    flight_date: "2026-12-01",
    flight_status: overrides.status ?? "active",
    departure: { airport: "John F Kennedy International", iata: "JFK", scheduled: "2026-12-01T05:00:00+00:00" },
    arrival: {
      airport: "Keflavik International",
      iata: overrides.arrivalIata ?? "KEF",
      terminal: null,
      gate: "D4",
      baggage: null,
      delay: 12,
      scheduled: overrides.scheduled === undefined ? "2026-12-01T13:00:00+00:00" : overrides.scheduled,
      estimated: "2026-12-01T13:12:00+00:00",
      actual: null,
    },
    airline: { name: "Icelandair" },
    flight: { iata: "FI615", icao: "ICE615" },
  };
}

describe("pickFlight", () => {
  it("maps the AviationStack shape to our Flight type", () => {
    const flight = pickFlight([raw({})], "FI615", NOW);
    expect(flight).toEqual({
      number: "FI615",
      icaoNumber: "ICE615",
      airline: "Icelandair",
      status: "active",
      origin: { iata: "JFK", airport: "John F Kennedy International" },
      arrival: {
        iata: "KEF",
        airport: "Keflavik International",
        terminal: null,
        gate: "D4",
        baggage: null,
        scheduled: "2026-12-01T13:00:00+00:00",
        estimated: "2026-12-01T13:12:00+00:00",
        actual: null,
        delayMinutes: 12,
      },
    });
  });

  it("prefers the flight landing at KEF closest to now", () => {
    const yesterday = raw({ scheduled: "2026-11-30T13:00:00+00:00" });
    const today = raw({ scheduled: "2026-12-01T13:00:00+00:00" });
    const elsewhere = raw({ arrivalIata: "LHR", scheduled: "2026-12-01T12:05:00+00:00" });

    const flight = pickFlight([yesterday, elsewhere, today], "FI615", NOW);
    expect(flight?.arrival.scheduled).toBe("2026-12-01T13:00:00+00:00");
    expect(flight?.arrival.iata).toBe("KEF");
  });

  it("returns null when nothing has a scheduled arrival", () => {
    expect(pickFlight([raw({ scheduled: null })], "FI615", NOW)).toBeNull();
    expect(pickFlight([], "FI615", NOW)).toBeNull();
  });

  it("turns an unknown status into 'unknown'", () => {
    expect(pickFlight([raw({ status: "boarding" })], "FI615", NOW)?.status).toBe("unknown");
  });
});

describe("fetchFlightFromAviationstack", () => {
  beforeEach(() => {
    vi.stubEnv("FLIGHT_API_KEY", "test-key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function mockFetch(body: unknown, status = 200) {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(body), { status }),
    );
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("sends the key and flight number, and returns the flight", async () => {
    const fetchMock = mockFetch({ data: [raw({})] });
    const flight = await fetchFlightFromAviationstack("FI615");

    expect(flight?.number).toBe("FI615");
    const url = fetchMock.mock.calls[0][0] as URL;
    expect(url.searchParams.get("access_key")).toBe("test-key");
    expect(url.searchParams.get("flight_iata")).toBe("FI615");
  });

  it("reports the rate limit from an error body", async () => {
    mockFetch({ error: { code: "usage_limit_reached", message: "limit" } });
    await expect(fetchFlightFromAviationstack("FI615")).rejects.toMatchObject({
      code: "rate_limited",
    });
  });

  it("reports the rate limit from HTTP 429", async () => {
    mockFetch({}, 429);
    await expect(fetchFlightFromAviationstack("FI615")).rejects.toMatchObject({
      code: "rate_limited",
    });
  });

  it("treats an unexpected response shape as an upstream error", async () => {
    mockFetch({ something: "else" });
    await expect(fetchFlightFromAviationstack("FI615")).rejects.toMatchObject({
      code: "upstream_error",
    });
  });

  it("fails clearly when the key is missing", async () => {
    vi.stubEnv("FLIGHT_API_KEY", "");
    await expect(fetchFlightFromAviationstack("FI615")).rejects.toMatchObject({
      code: "upstream_error",
    });
  });
});
