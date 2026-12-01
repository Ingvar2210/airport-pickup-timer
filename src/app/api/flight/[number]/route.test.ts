import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearFlightCache } from "@/lib/flight/getFlight";
import { GET } from "./route";

async function call(number: string) {
  const response = await GET(new Request(`http://test/api/flight/${number}`), {
    params: Promise.resolve({ number }),
  });
  return { status: response.status, body: await response.json() };
}

describe("GET /api/flight/[number] with mock data", () => {
  beforeEach(() => {
    vi.stubEnv("FLIGHT_API_KEY", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns a known flight", async () => {
    const { status, body } = await call("fi 615");
    expect(status).toBe(200);
    expect(body).toMatchObject({ ok: true, source: "mock", flight: { number: "FI615" } });
  });

  it("returns 400 for something that isn't a flight number", async () => {
    const { status, body } = await call("hello");
    expect(status).toBe(400);
    expect(body).toMatchObject({ ok: false, error: "invalid_number" });
  });

  it("returns 404 for an unknown flight", async () => {
    const { status, body } = await call("FI1");
    expect(status).toBe(404);
    expect(body).toMatchObject({ ok: false, error: "not_found" });
  });
});

describe("GET /api/flight/[number] with live data", () => {
  beforeEach(() => {
    vi.stubEnv("FLIGHT_API_KEY", "test-key");
    clearFlightCache();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("calls the flight API once, then serves the cache", async () => {
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            data: [
              {
                flight_date: "2026-12-01",
                flight_status: "active",
                departure: { airport: "JFK", iata: "JFK", scheduled: "2026-12-01T05:00:00+00:00" },
                arrival: { airport: "Keflavik", iata: "KEF", scheduled: "2026-12-01T13:00:00+00:00" },
                airline: { name: "Icelandair" },
                flight: { iata: "FI615" },
              },
            ],
          }),
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = await call("FI615");
    const second = await call("FI615");

    expect(first.body).toMatchObject({ ok: true, source: "live" });
    expect(second.body).toMatchObject({ ok: true, source: "live" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns 429 with a friendly message when the limit is reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: "usage_limit_reached", message: "x" } })),
      ),
    );

    const { status, body } = await call("FI205");
    expect(status).toBe(429);
    expect(body).toMatchObject({ ok: false, error: "rate_limited" });
  });
});
