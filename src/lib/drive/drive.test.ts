import { describe, expect, it } from "vitest";
import { KEF, distanceKm, isInIceland, parseLatLon } from "@/lib/places";
import { estimateDriveTime } from "./getDriveTime";
import { toDriveTime } from "./mapbox";

const REYKJAVIK = { lat: 64.1466, lon: -21.9426 };

describe("toDriveTime", () => {
  it("turns seconds and metres into minutes and km", () => {
    expect(
      toDriveTime({ code: "Ok", routes: [{ duration: 2712.4, distance: 49213.8 }] }),
    ).toEqual({ durationMinutes: 45, distanceKm: 49.2 });
  });

  it("fails when Mapbox finds no route", () => {
    expect(() => toDriveTime({ code: "NoRoute", routes: [] })).toThrow(/NoRoute/);
  });

  it("fails on an unexpected shape", () => {
    expect(() => toDriveTime({ message: "Not Authorized - Invalid Token" })).toThrow();
  });
});

describe("estimateDriveTime (mock)", () => {
  it("gives Reykjavík to KEF roughly the real drive time", () => {
    const { durationMinutes } = estimateDriveTime(REYKJAVIK, KEF);
    expect(durationMinutes).toBeGreaterThan(40);
    expect(durationMinutes).toBeLessThan(60);
  });
});

describe("places", () => {
  it("measures Reykjavík to KEF as about 37 km in a straight line", () => {
    expect(distanceKm(REYKJAVIK, KEF)).toBeCloseTo(37, 0);
  });

  it("knows what is in Iceland", () => {
    expect(isInIceland(REYKJAVIK)).toBe(true);
    expect(isInIceland({ lat: 51.5, lon: -0.12 })).toBe(false); // London
  });

  it("parses valid coordinates and rejects bad ones", () => {
    expect(parseLatLon("64.1", "-21.9")).toEqual({ lat: 64.1, lon: -21.9 });
    expect(parseLatLon("abc", "-21.9")).toBeNull();
    expect(parseLatLon("", "-21.9")).toBeNull();
    expect(parseLatLon(null, "-21.9")).toBeNull();
    expect(parseLatLon("95", "-21.9")).toBeNull();
  });
});
