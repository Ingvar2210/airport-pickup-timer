import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearFlightCache, getFlight } from "./getFlight";

const FEED = `<arrivals><flight><flightno>EZY3315</flightno><from>Edinburgh</from>
<datetime>3.12.2026 19:35:00</datetime><time>19:35</time>
<estimated>20:10</estimated><status>Landed 20:15</status></flight></arrivals>`;

/** AviationStack still thinks the flight hasn't landed, but knows the gate and belt. */
function aviationstack(scheduled = "2026-12-03T19:35:00+00:00") {
  return {
    flight_date: "2026-12-03",
    flight_status: "scheduled",
    departure: { airport: "Edinburgh", iata: "EDI", scheduled: "2026-12-03T17:00:00+00:00" },
    arrival: { airport: "Keflavik", iata: "KEF", scheduled, estimated: null, gate: "D32", baggage: "3" },
    airline: { name: "easyJet" },
    flight: { iata: "U23315", icao: "EZY3315" },
  };
}

function stub({ feed, api }: { feed: () => Response; api: () => Response }) {
  const fetchMock = vi.fn(async (url: string | URL) =>
    new URL(url).hostname === "xml.kefairport.com" ? feed() : api(),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const json = (body: unknown) => new Response(JSON.stringify(body));
const quotaUsedUp = () => json({ error: { code: "usage_limit_reached", message: "x" } });

describe("getFlight with the airport's feed", () => {
  beforeEach(() => {
    vi.stubEnv("FLIGHT_API_KEY", "test-key");
    vi.stubEnv("FLIGHT_API_MOCK", "");
    vi.stubEnv("KEF_FEED", "");
    clearFlightCache();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("takes times from the airport, and gate and belt from AviationStack", async () => {
    stub({ feed: () => new Response(FEED), api: () => json({ data: [aviationstack()] }) });
    expect(await getFlight("U23315")).toMatchObject({
      provider: "kef",
      flight: {
        number: "U23315",
        status: "landed",
        arrival: { actual: "2026-12-03T20:15:00.000Z", gate: "D32", baggage: "3" },
      },
    });
  });

  it("finds the flight by either code, asking each service only once", async () => {
    const fetchMock = stub({ feed: () => new Response(FEED), api: () => json({ data: [aviationstack()] }) });
    expect((await getFlight("EZY3315")).flight?.number).toBe("U23315");
    expect((await getFlight("U23315")).flight?.number).toBe("U23315");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("doesn't use another day's belt", async () => {
    stub({ feed: () => new Response(FEED), api: () => json({ data: [aviationstack("2026-12-02T19:35:00+00:00")] }) });
    expect((await getFlight("U23315")).flight?.arrival.baggage).toBeNull();
  });

  it("still works when the AviationStack quota is used up, and doesn't keep asking", async () => {
    const fetchMock = stub({ feed: () => new Response(FEED), api: quotaUsedUp });
    expect((await getFlight("EZY3315")).flight?.status).toBe("landed");
    await getFlight("EZY3315");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("uses AviationStack alone when the feed is down", async () => {
    stub({ feed: () => new Response("", { status: 503 }), api: () => json({ data: [aviationstack()] }) });
    expect(await getFlight("U23315")).toMatchObject({
      provider: "aviationstack",
      flight: { number: "U23315", status: "scheduled" },
    });
  });
});
