/**
 * Turns what a user types ("fi 615", "FI0615") into an IATA flight number
 * ("FI615"), or returns null if it can't be one.
 *
 * Format: a 2-character airline code (letters or a letter and a digit),
 * then 1–4 digits, then an optional letter.
 */
const FLIGHT_NUMBER = /^([A-Z][A-Z0-9]|[0-9][A-Z])(\d{1,4})([A-Z]?)$/;

export function normalizeFlightNumber(input: string): string | null {
  const compact = input.replace(/\s+/g, "").toUpperCase();
  const match = FLIGHT_NUMBER.exec(compact);
  if (!match) return null;

  const [, airline, digits, suffix] = match;
  // Drop leading zeros ("FI0615" → "FI615"), but keep a single "0".
  const number = String(Number(digits));
  return `${airline}${number}${suffix}`;
}
