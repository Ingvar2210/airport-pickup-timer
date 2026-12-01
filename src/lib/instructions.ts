/**
 * What the driver should do right now, worked out from the flight status and
 * the milestone the passenger has tapped. Browser-safe.
 */

import type { Flight } from "@/lib/flight/types";
import type { BadgeStatus } from "@/components/StatusBadge";
import { formatClock, type Milestone } from "@/lib/trip";

/** The passenger's milestone wins once they tap one; before that we go by the flight. */
export function currentMilestone(flight: Flight, tapped: Milestone | null): Milestone {
  if (tapped) return tapped;
  return flight.status === "landed" ? "landed" : "in-air";
}

/** The status badge for the flight card. */
export function flightBadge(flight: Flight): BadgeStatus {
  if (flight.status === "cancelled" || flight.status === "diverted") return "cancelled";
  if (flight.status === "landed") return "landed";
  if ((flight.arrival.delayMinutes ?? 0) >= 15) return "delayed";
  if (flight.status === "active") return "in-flight";
  return "scheduled";
}

export type Instruction = { tone: "accent" | "success" | "danger"; text: string };

export function driverInstruction(
  flight: Flight,
  milestone: Milestone,
  arrival: Date,
  door: string,
): Instruction {
  if (flight.status === "cancelled" || flight.status === "diverted") {
    return { tone: "danger", text: `Flight ${flight.status} · Contact your passenger or the airline` };
  }
  const delay = flight.arrival.delayMinutes ?? 0;
  switch (milestone) {
    case "in-air":
      return delay >= 15
        ? { tone: "danger", text: `Delayed ${delay} min · Now landing at ${formatClock(arrival)}` }
        : { tone: "accent", text: `In the air · Landing at ${formatClock(arrival)}` };
    case "landed":
      return { tone: "accent", text: "Landed · Hold at the waiting lot" };
    case "immigration":
      return { tone: "accent", text: "Hold at waiting lot · At passport control" };
    case "baggage":
      return { tone: "accent", text: "Get ready · At baggage claim" };
    case "curb":
      return {
        tone: "success",
        text: door ? `Drive to Door ${door} · Passenger at the curb` : "Drive to the pickup area · Passenger at the curb",
      };
  }
}
