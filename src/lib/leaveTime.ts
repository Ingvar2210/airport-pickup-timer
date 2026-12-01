/**
 * When should the driver leave home? Browser-safe.
 *
 *   leave at = pickup time − drive time (with traffic and weather) − parking time
 *
 * The pickup time already includes the passenger's walk-out time (see trip.ts),
 * so the driver arrives a few minutes before the passenger is at the curb.
 */

/** Minutes to get into the KEF waiting lot and park. Our own estimate. */
export const PARKING_MINUTES = 5;

/** "Get ready" starts this many minutes before it's time to leave. */
export const GET_READY_MINUTES = 10;

export function leaveAt(pickup: Date, driveMinutes: number): Date {
  return new Date(pickup.getTime() - (driveMinutes + PARKING_MINUTES) * 60_000);
}

/**
 * The phase changes only a few times, so it is safe to announce
 * (the accessibility skill: announce milestones, not every second).
 *
 * - wait: plenty of time
 * - soon: leave within the next 10 minutes
 * - now:  time to go (up to 5 minutes late)
 * - late: more than 5 minutes past the leave time
 */
export type LeavePhase = "wait" | "soon" | "now" | "late";

export function leavePhase(now: number, leave: Date): LeavePhase {
  const minutesLeft = (leave.getTime() - now) / 60_000;
  if (minutesLeft > GET_READY_MINUTES) return "wait";
  if (minutesLeft > 0) return "soon";
  if (minutesLeft > -5) return "now";
  return "late";
}

/** Whole minutes until the leave time (negative when late), rounded towards "leave earlier". */
export function minutesUntil(now: number, leave: Date): number {
  return Math.floor((leave.getTime() - now) / 60_000);
}
