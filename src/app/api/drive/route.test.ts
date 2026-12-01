import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDriveCache } from "@/lib/drive/getDriveTime";
import { clearWeatherCache } from "@/lib/weather/getWeather";
import { GET } from "./route";

const REYKJAVIK = "lat=64.1466&lon=-21.9426";

async function call(query: string) {
  const response = await GET(new Request(`http://test/api/drive?${query}`));
  return { status: response.status, body: await response.json() };
}

describe("GET /api/drive with mock data", () => {
  beforeEach(() => {
    vi.stubEnv("MAPBOX_TOKEN", "");
    vi.stubEnv("OPENWEATHER_API_KEY", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns drive time, weather and the weather buffer", async () => {
    const { status, body } = await call(REYKJAVIK);
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.drive.source).toBe("mock");
    expect(body.weather).toMatchObject({ condition: "snow", source: "mock" });
    expect(body.weatherDelay.extraPercent).toBe(30); // snow 25 + strong wind 5
    expect(body.adjustedDurationMinutes).toBeGreaterThan(body.drive.durationMinutes);
    expect(body.warnings).toEqual([]);
  });

  it("uses no buffer in the clear-weather scenario", async () => {
    vi.stubEnv("WEATHER_MOCK_SCENARIO", "clear");
    const { body } = await call(REYKJAVIK);
    expect(body.weatherDelay.extraPercent).toBe(0);
    expect(body.adjustedDurationMinutes).toBe(body.drive.durationMinutes);
  });

  it("rejects a missing or invalid location", async () => {
    expect((await call("lat=abc&lon=1")).status).toBe(400);
    expect((await call("")).body.error).toBe("invalid_location");
  });

  it("rejects a location outside Iceland", async () => {
    const { status, body } = await call("lat=51.5&lon=-0.12");
    expect(status).toBe(400);
    expect(body.error).toBe("outside_iceland");
  });
});

describe("GET /api/drive with live data", () => {
  beforeEach(() => {
    vi.stubEnv("MAPBOX_TOKEN", "test-token");
    vi.stubEnv("OPENWEATHER_API_KEY", "test-key");
    clearDriveCache();
    clearWeatherCache();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const mapboxBody = { code: "Ok", routes: [{ duration: 2700, distance: 49000 }] };
  const weatherBody = {
    weather: [{ id: 800, description: "clear sky" }],
    main: { temp: 3 },
    wind: { speed: 4, gust: 6 },
    visibility: 10000,
  };

  function stubFetch(weather: () => Response) {
    const fetchMock = vi.fn(async (url: URL) =>
      url.hostname === "api.mapbox.com"
        ? new Response(JSON.stringify(mapboxBody))
        : weather(),
    );
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("sends lon,lat to Mapbox and caches both calls", async () => {
    const fetchMock = stubFetch(() => new Response(JSON.stringify(weatherBody)));

    const first = await call(REYKJAVIK);
    await call(REYKJAVIK);

    expect(first.body).toMatchObject({
      ok: true,
      drive: { durationMinutes: 45, distanceKm: 49, source: "live" },
      weather: { condition: "clear", source: "live" },
      adjustedDurationMinutes: 45,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2); // one Mapbox + one weather, then cached

    const mapboxUrl = fetchMock.mock.calls
      .map(([url]) => url)
      .find((url) => url.hostname === "api.mapbox.com");
    expect(mapboxUrl?.pathname).toContain("-21.9426,64.1466;");
  });

  it("still returns the drive time when the weather API fails", async () => {
    stubFetch(() => new Response("oops", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { status, body } = await call(REYKJAVIK);
    expect(status).toBe(200);
    expect(body.weather).toBeNull();
    expect(body.warnings).toEqual(["weather_unavailable"]);
    expect(body.adjustedDurationMinutes).toBe(45);
  });

  it("returns 502 when Mapbox fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const { status, body } = await call(REYKJAVIK);
    expect(status).toBe(502);
    expect(body.error).toBe("upstream_error");
  });
});
