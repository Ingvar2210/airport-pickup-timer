import "server-only";
import { redisConfigured, redisGetJson, redisSetJson } from "@/lib/redis";
import type { DriverStep, Milestone, TripStatus } from "@/lib/trip";

/**
 * Stores what the passenger and the driver tapped, so each can see the other
 * on their own phone. They have separate keys, so one never overwrites the other.
 *
 * - On Vercel: Redis, shared by every server instance.
 * - Locally without Redis: memory. Works for two tabs on one computer,
 *   because `npm run dev` is a single server.
 *
 * Statuses are deleted after 24 hours: a pickup is over by then.
 */

const TTL_SECONDS = 24 * 60 * 60;
const memory = new Map<string, { value: unknown; expiresAt: number }>();
const passengerKey = (id: string) => `trip:${id}:status`;
const driverKey = (id: string) => `trip:${id}:driver`;

async function read<T>(key: string): Promise<T | null> {
  if (redisConfigured()) return redisGetJson<T>(key);
  const entry = memory.get(key);
  return entry && entry.expiresAt >= Date.now() ? (entry.value as T) : null;
}

async function write(key: string, value: unknown): Promise<void> {
  if (redisConfigured()) await redisSetJson(key, value, TTL_SECONDS);
  else memory.set(key, { value, expiresAt: Date.now() + TTL_SECONDS * 1000 });
}

export function getTripStatus(id: string): Promise<TripStatus | null> {
  return read<TripStatus>(passengerKey(id));
}

export async function setTripStatus(id: string, milestone: Milestone): Promise<TripStatus> {
  const status: TripStatus = { milestone, updatedAt: new Date().toISOString() };
  await write(passengerKey(id), status);
  return status;
}

export async function getDriverStep(id: string): Promise<DriverStep> {
  return (await read<DriverStep>(driverKey(id))) ?? "home";
}

export function setDriverStep(id: string, step: DriverStep): Promise<void> {
  return write(driverKey(id), step);
}

/** For tests only. */
export function clearTripStatuses() {
  memory.clear();
}
