import "server-only";
import { ApiError } from "@/lib/apiError";
import { airlineName, toIataNumber } from "./airlines";
import { isIcaoFlightNumber, normalizeFlightNumber } from "./flightNumber";
import type { Flight, FlightStatus } from "./types";

/**
 * Keflavík Airport's own arrivals feed (idea and first version: Ingvar).
 * One request returns every arrival for today and tomorrow. No key needed.
 *
 *   <flight>
 *     <flightno>FI614</flightno>
 *     <from>New York JFK</from>
 *     <datetime>2.12.2026 06:10:00</datetime>   scheduled, day.month.year
 *     <time>06:10</time>
 *     <estimated>05:42</estimated>              can be empty
 *     <status>Landed 05:50</status>
 *   </flight>
 *
 * The feed has no gate, belt or airline name. getFlight.ts adds those from
 * AviationStack when it can.
 */

const FEED_URL = "https://xml.kefairport.com/arrivals.xml";
const DAY = 24 * 60 * 60 * 1000;

/** The text inside <name>…</name>, or "" if it is missing. */
function tag(xml: string, name: string): string {
  const text = new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1] ?? "";
  return text.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
}

/** "2.12.2026 06:10:00" → a Date. Iceland is on UTC all year. */
function parseDateTime(value: string): Date | null {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4}) (\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  // Never use Date.parse() here: it reads 2.12.2026 as February 12.
  const [day, month, year, hour, minute] = match.slice(1).map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute));
}

/**
 * A clock time such as "00:10" has no date, so pick the one closest to the
 * scheduled time. A flight due at 23:50 can land at 00:10 the next day.
 */
function clockNear(value: string, scheduled: Date): Date | null {
  const match = /(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  const time = new Date(scheduled);
  time.setUTCHours(Number(match[1]), Number(match[2]), 0, 0);
  const gap = time.getTime() - scheduled.getTime();
  if (gap > DAY / 2) return new Date(time.getTime() - DAY);
  if (gap < -DAY / 2) return new Date(time.getTime() + DAY);
  return time;
}

function toStatus(text: string): FlightStatus {
  if (/landed|bag/i.test(text)) return "landed";
  if (/cancel/i.test(text)) return "cancelled";
  if (/divert/i.test(text)) return "diverted";
  if (/on time|estimated|delayed/i.test(text)) return "scheduled";
  return "unknown";
}

function toFlight(xml: string): Flight | null {
  const listed = normalizeFlightNumber(tag(xml, "flightno"));
  const scheduled = parseDateTime(tag(xml, "datetime"));
  if (!listed || !scheduled) return null;

  const statusText = tag(xml, "status");
  const status = toStatus(statusText);
  const estimated = clockNear(tag(xml, "estimated"), scheduled);
  const actual = status === "landed" ? clockNear(statusText, scheduled) : null;
  const late = estimated ? Math.round((estimated.getTime() - scheduled.getTime()) / 60_000) : 0;
  const number = toIataNumber(listed);

  return {
    number,
    icaoNumber: isIcaoFlightNumber(listed) ? listed : null,
    airline: airlineName(number),
    status,
    origin: { iata: null, airport: tag(xml, "from") || null },
    arrival: {
      iata: "KEF",
      airport: "Keflavik International",
      terminal: null,
      gate: null,
      baggage: null,
      scheduled: scheduled.toISOString(),
      estimated: estimated?.toISOString() ?? null,
      actual: actual?.toISOString() ?? null,
      delayMinutes: Math.max(0, late), // an early flight isn't delayed
    },
  };
}

export function parseKefFeed(xml: string): Flight[] {
  const flights = (xml.match(/<flight>[\s\S]*?<\/flight>/g) ?? [])
    .map(toFlight)
    .filter((flight): flight is Flight => flight !== null);
  // An empty list means the feed changed or broke, not that nobody is flying.
  if (flights.length === 0) throw new ApiError("upstream_error", "The KEF feed had no readable flights.");
  return flights;
}

export async function fetchKefFeed(): Promise<Flight[]> {
  let response: Response;
  try {
    response = await fetch(FEED_URL, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ApiError("upstream_error", "Could not reach the KEF feed.");
  }
  if (!response.ok) throw new ApiError("upstream_error", `The KEF feed answered ${response.status}.`);
  return parseKefFeed(await response.text());
}
