/**
 * A trip is everything the driver enters on the setup screen. It lives in
 * the URL (?flight=FI615&type=international…), so the passenger link is
 * just the same query string on /trip/passenger. No database needed yet.
 *
 * This file runs in the browser too, so it must not import server code.
 */

import { normalizeFlightNumber } from "@/lib/flight/flightNumber";

export type PassengerType = "international" | "domestic";
export type Luggage = "carry-on" | "checked";

export type Trip = {
  flight: string;
  passengerType: PassengerType;
  luggage: Luggage;
  driver: string;
  car: string;
  colour: string;
  plate: string;
  /** Pickup door number, "1" to "5", or "" if not chosen yet. */
  door: string;
};

export const DOORS = ["1", "2", "3", "4", "5"] as const;

/** The passenger's journey through the terminal, in order. */
export const MILESTONES = ["in-air", "landed", "immigration", "baggage", "curb"] as const;
export type Milestone = (typeof MILESTONES)[number];

export const MILESTONE_LABELS: Record<Milestone, string> = {
  "in-air": "In air",
  landed: "Landed",
  immigration: "Immigration",
  baggage: "Baggage",
  curb: "At curb",
};

type Params = { get(name: string): string | null };

/** What a Next.js page receives as `searchParams`. */
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Turns Next.js search params into something tripFromParams can read. */
export function toURLSearchParams(params: Record<string, string | string[] | undefined>) {
  const result = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") result.set(key, value);
  }
  return result;
}

/** Reads a trip from the URL. Returns null if the flight number is missing or invalid. */
export function tripFromParams(params: Params): Trip | null {
  const flight = normalizeFlightNumber(params.get("flight") ?? "");
  if (!flight) return null;

  const door = params.get("door") ?? "";
  return {
    flight,
    passengerType: params.get("type") === "domestic" ? "domestic" : "international",
    luggage: params.get("luggage") === "carry-on" ? "carry-on" : "checked",
    driver: (params.get("driver") ?? "").slice(0, 60),
    car: (params.get("car") ?? "").slice(0, 60),
    colour: (params.get("colour") ?? "").slice(0, 30),
    plate: (params.get("plate") ?? "").slice(0, 12).toUpperCase(),
    door: (DOORS as readonly string[]).includes(door) ? door : "",
  };
}

/** The query string for a trip, without the leading "?". */
export function tripToQuery(trip: Trip): string {
  const params = new URLSearchParams({
    flight: trip.flight,
    type: trip.passengerType,
    luggage: trip.luggage,
  });
  for (const [key, value] of [
    ["driver", trip.driver],
    ["car", trip.car],
    ["colour", trip.colour],
    ["plate", trip.plate],
    ["door", trip.door],
  ] as const) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

/**
 * Minutes from landing until the passenger walks out of the terminal.
 * Our own estimates for KEF: taxi and deplaning 10 min, passport control
 * adds 15 for international passengers, checked bags add 20.
 * Change them here if user testing shows different numbers.
 */
export function walkOutMinutes(trip: Pick<Trip, "passengerType" | "luggage">): number {
  let minutes = 10;
  if (trip.passengerType === "international") minutes += 15;
  if (trip.luggage === "checked") minutes += 20;
  return minutes;
}

/** When the passenger should be at the curb: arrival time plus the walk-out time. */
export function pickupTime(arrivalIso: string, trip: Pick<Trip, "passengerType" | "luggage">): Date {
  return new Date(new Date(arrivalIso).getTime() + walkOutMinutes(trip) * 60_000);
}

/** "08:42" for 8 min 42 s, "1:05:00" for over an hour. Never negative. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** "14:32" in Iceland time (UTC all year). */
export function formatClock(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Atlantic/Reykjavik",
  });
}
