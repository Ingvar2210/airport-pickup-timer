/**
 * What the driver should do right now, worked out from the flight status and
 * the milestone the passenger has tapped. Browser-safe.
 */

import type { Flight } from "@/lib/flight/types";
import type { BadgeStatus } from "@/components/StatusBadge";
import type { LeavePhase } from "@/lib/leaveTime";
import { type DriverStep, formatClock, type Milestone } from "@/lib/trip";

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

/** When the driver should leave, once we know where they are. See leaveTime.ts. */
export type LeaveInfo = { at: Date; phase: LeavePhase; driveMinutes: number };

/** What to tell a driver who is still at home. */
function leaveInstruction(leave: LeaveInfo, delay: number): Instruction {
  const at = formatClock(leave.at);
  switch (leave.phase) {
    case "wait":
      return delay >= 15
        ? { tone: "danger", text: `Delayed ${delay} min · Leave home at ${at} instead` }
        : { tone: "accent", text: `Relax · Leave home at ${at}` };
    case "soon":
      return { tone: "accent", text: `Get ready · Leave home at ${at}` };
    case "now":
      return { tone: "success", text: `Leave now · ${leave.driveMinutes} min drive to KEF` };
    case "late":
      return { tone: "danger", text: "Leave now · You're running late" };
  }
}

export function driverInstruction(
  flight: Flight,
  milestone: Milestone,
  arrival: Date,
  /** Where to meet, for example "Door 4" or a pickup point's name. "" if not chosen. */
  place: string,
  leave?: LeaveInfo,
  driverStep: DriverStep = "home",
): Instruction {
  if (flight.status === "cancelled" || flight.status === "diverted") {
    return { tone: "danger", text: `Flight ${flight.status} · Contact your passenger or the airline` };
  }
  const delay = flight.arrival.delayMinutes ?? 0;
  switch (milestone) {
    case "in-air":
      // Once the driver has left, "Leave now" and "running late" make no sense.
      if (driverStep !== "home") {
        const driver = driverStep === "on-the-way" ? "On your way" : "Hold at the waiting lot";
        return delay >= 15
          ? { tone: "danger", text: `${driver} · Delayed ${delay} min, lands ${formatClock(arrival)}` }
          : { tone: "accent", text: `${driver} · Landing at ${formatClock(arrival)}` };
      }
      if (leave) return leaveInstruction(leave, delay);
      return delay >= 15
        ? { tone: "danger", text: `Delayed ${delay} min · Now landing at ${formatClock(arrival)}` }
        : { tone: "accent", text: `In the air · Landing at ${formatClock(arrival)}` };
    case "landed":
      if (driverStep === "on-the-way") return { tone: "accent", text: "On your way · Passenger has landed" };
      // Once landed, only nag if it is already time to leave.
      if (driverStep === "home" && leave && (leave.phase === "now" || leave.phase === "late")) return leaveInstruction(leave, delay);
      return { tone: "accent", text: "Landed · Hold at the waiting lot" };
    case "immigration":
      return { tone: "accent", text: "Hold at waiting lot · At passport control" };
    case "baggage":
      return { tone: "accent", text: "Get ready · At baggage claim" };
    case "curb":
      return {
        tone: "success",
        text: place ? `Drive to ${place} · Passenger at the curb` : "Drive to the pickup area · Passenger at the curb",
      };
  }
}
