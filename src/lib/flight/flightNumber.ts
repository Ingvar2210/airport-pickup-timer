/**
 * Turns what a user types ("fi 615", "FI0615", "ezy 3315") into a clean
 * flight number ("FI615", "EZY3315"), or returns null if it can't be one.
 *
 * Every airline has two codes, and people use both:
 * - IATA: 2 characters (letters, or a letter and a digit): FI, U2, W6, SK
 * - ICAO: 3 letters: ICE, EZY, WZZ, SAS. KEF's own arrivals board and many
 *   foreign airlines write flights this way, for example "EZY3315".
 *
 * Format: an airline code, then 1–4 digits, then an optional letter.
 */
const FLIGHT_NUMBER = /^([A-Z]{3}|[A-Z][A-Z0-9]|[0-9][A-Z])(\d{1,4})([A-Z]?)$/;

export function normalizeFlightNumber(input: string): string | null {
  const compact = input.replace(/\s+/g, "").toUpperCase();
  const match = FLIGHT_NUMBER.exec(compact);
  if (!match) return null;

  const [, airline, digits, suffix] = match;
  // Drop leading zeros ("FI0615" → "FI615"), but keep a single "0".
  const number = String(Number(digits));
  return `${airline}${number}${suffix}`;
}

/** True for a 3-letter (ICAO) flight number like "EZY3315", false for "U23315". */
export function isIcaoFlightNumber(number: string): boolean {
  return /^[A-Z]{3}\d/.test(number);
}
