import { describe, expect, it } from "vitest";
import type { Flight } from "@/lib/flight/types";
import { currentMilestone, driverInstruction, flightBadge } from "./instructions";

function flight(overrides: Partial<Flight> & { delay?: number } = {}): Flight {
  const { delay = 0, ...rest } = overrides;
  return {
    number: "FI615",
    icaoNumber: "ICE615",
    airline: "Icelandair",
    status: "active",
    origin: { iata: "JFK", airport: "John F Kennedy International" },
    arrival: {
      iata: "KEF",
      airport: "Keflavik International",
      terminal: null,
      gate: null,
      baggage: null,
      scheduled: "2026-12-04T14:00:00Z",
      estimated: null,
      actual: null,
      delayMinutes: delay,
    },
    ...rest,
  };
}

const ARRIVAL = new Date("2026-12-04T14:00:00Z");

describe("currentMilestone", () => {
  it("uses the flight status until the passenger taps a milestone", () => {
    expect(currentMilestone(flight(), null)).toBe("in-air");
    expect(currentMilestone(flight({ status: "landed" }), null)).toBe("landed");
    expect(currentMilestone(flight({ status: "landed" }), "baggage")).toBe("baggage");
  });
});

describe("flightBadge", () => {
  it("shows delays of 15 minutes or more", () => {
    expect(flightBadge(flight())).toBe("in-flight");
    expect(flightBadge(flight({ delay: 45 }))).toBe("delayed");
    expect(flightBadge(flight({ status: "cancelled" }))).toBe("cancelled");
  });
});

describe("driverInstruction", () => {
  it("tells the driver to wait while the passenger is inside", () => {
    expect(driverInstruction(flight(), "immigration", ARRIVAL, "Door 4")).toEqual({
      tone: "accent",
      text: "Hold at waiting lot · At passport control",
    });
  });

  it("tells the driver to go once the passenger is at the curb", () => {
    expect(driverInstruction(flight(), "curb", ARRIVAL, "Door 4").text).toContain("Door 4");
  });

  it("tells a driver at home when to leave", () => {
    const at = new Date("2026-12-04T13:08:00Z");
    const leave = (phase: "wait" | "soon" | "now" | "late") => ({ at, phase, driveMinutes: 47 });
    expect(driverInstruction(flight(), "in-air", ARRIVAL, "", leave("wait")).text).toBe(
      "Relax · Leave home at 13:08",
    );
    expect(driverInstruction(flight(), "in-air", ARRIVAL, "", leave("soon")).text).toContain("Get ready");
    expect(driverInstruction(flight(), "in-air", ARRIVAL, "", leave("now"))).toEqual({
      tone: "success",
      text: "Leave now · 47 min drive to KEF",
    });
    expect(driverInstruction(flight({ delay: 45 }), "in-air", ARRIVAL, "", leave("wait")).text).toBe(
      "Delayed 45 min · Leave home at 13:08 instead",
    );
    // After landing, only "leave now" overrides "hold at the waiting lot".
    expect(driverInstruction(flight({ status: "landed" }), "landed", ARRIVAL, "", leave("wait")).text).toContain(
      "waiting lot",
    );
    expect(driverInstruction(flight({ status: "landed" }), "landed", ARRIVAL, "", leave("late")).tone).toBe(
      "danger",
    );
  });

  it("stops saying 'leave now' once the driver is on the way", () => {
    const late = { at: new Date("2026-12-04T13:08:00Z"), phase: "late" as const, driveMinutes: 47 };
    expect(driverInstruction(flight(), "in-air", ARRIVAL, "", late, "on-the-way")).toEqual({
      tone: "accent",
      text: "On your way · Landing at 14:00",
    });
    expect(driverInstruction(flight({ delay: 45 }), "in-air", ARRIVAL, "", late, "on-the-way").text).toContain("Delayed 45");
    expect(driverInstruction(flight(), "landed", ARRIVAL, "", late, "on-the-way").text).toContain("has landed");
    expect(driverInstruction(flight(), "landed", ARRIVAL, "", late, "at-airport").text).toContain("waiting lot");
    expect(driverInstruction(flight(), "curb", ARRIVAL, "Door 4", late, "on-the-way").text).toContain("Door 4");
  });

  it("warns about delays and cancellations", () => {
    expect(driverInstruction(flight({ delay: 45 }), "in-air", ARRIVAL, "").tone).toBe("danger");
    expect(driverInstruction(flight({ status: "cancelled" }), "in-air", ARRIVAL, "").tone).toBe("danger");
  });
});
