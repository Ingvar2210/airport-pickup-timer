"use client";

/**
 * React hooks used by the driver and passenger pages. Browser code only.
 */

import { useCallback, useEffect, useState } from "react";
import type { Flight, FlightErrorCode, FlightResponse } from "@/lib/flight/types";
import { MILESTONES, type Milestone } from "@/lib/trip";

/** The current time, updated every second. null until the page has loaded in the browser. */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export type FlightState =
  | { kind: "loading" }
  | { kind: "ok"; flight: Flight; source: "live" | "mock"; fetchedAt: string }
  | { kind: "error"; error: FlightErrorCode | "network"; message: string };

/** Our server caches each flight for 10 minutes, so asking more often is pointless. */
const REFRESH_MS = 10 * 60 * 1000;

/** Loads a flight from our own API (never AviationStack directly) and refreshes it every 10 minutes. */
export function useFlight(number: string) {
  const [state, setState] = useState<FlightState>({ kind: "loading" });

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/flight/${encodeURIComponent(number)}`);
      const body = (await response.json()) as FlightResponse;
      setState(
        body.ok
          ? { kind: "ok", flight: body.flight, source: body.source, fetchedAt: body.fetchedAt }
          : { kind: "error", error: body.error, message: body.message },
      );
    } catch {
      setState({
        kind: "error",
        error: "network",
        message: "Couldn't reach the server. Check your connection and try again.",
      });
    }
  }, [number]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    load();
  }, [load]);

  return { state, retry };
}

/**
 * The milestone the passenger has tapped, shared between browser tabs with
 * localStorage. This makes the demo work with the driver and passenger
 * views open side by side on one computer.
 *
 * TODO: replace with a real backend (the CMS database) so it works across phones.
 */
export function useSharedMilestone(flight: string) {
  const key = `apt-milestone-${flight}`;
  const [milestone, setMilestone] = useState<Milestone | null>(null);

  useEffect(() => {
    const read = () => {
      try {
        const value = localStorage.getItem(key);
        setMilestone((MILESTONES as readonly string[]).includes(value ?? "") ? (value as Milestone) : null);
      } catch {
        // Storage can be blocked (private mode). The page still works without it.
      }
    };
    read();
    // The "storage" event fires when another tab changes the value.
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) read();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  const update = useCallback(
    (next: Milestone) => {
      setMilestone(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        // See above.
      }
    },
    [key],
  );

  return [milestone, update] as const;
}
