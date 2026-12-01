import { NextResponse } from "next/server";
import { FlightApiError } from "@/lib/flight/aviationstack";
import { normalizeFlightNumber } from "@/lib/flight/flightNumber";
import { getFlight } from "@/lib/flight/getFlight";
import type { FlightErrorCode, FlightResponse } from "@/lib/flight/types";

/**
 * GET /api/flight/FI615
 *
 * Our proxy in front of the flight API. The browser calls this route, so
 * the API key stays on the server and every call goes through the cache.
 */

const STATUS_FOR_ERROR: Record<FlightErrorCode, number> = {
  invalid_number: 400,
  not_found: 404,
  rate_limited: 429,
  upstream_error: 502,
};

function errorResponse(error: FlightErrorCode, message: string) {
  const body: FlightResponse = { ok: false, error, message };
  return NextResponse.json(body, { status: STATUS_FOR_ERROR[error] });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ number: string }> },
) {
  const { number: raw } = await params;
  const number = normalizeFlightNumber(decodeURIComponent(raw));
  if (!number) {
    return errorResponse(
      "invalid_number",
      "That doesn't look like a flight number. Try something like FI615.",
    );
  }

  try {
    const { flight, source, fetchedAt } = await getFlight(number);
    if (!flight) {
      return errorResponse(
        "not_found",
        `We couldn't find flight ${number}. Check the number on your booking.`,
      );
    }

    const body: FlightResponse = {
      ok: true,
      flight,
      source,
      fetchedAt: fetchedAt.toISOString(),
    };
    return NextResponse.json(body);
  } catch (error) {
    if (error instanceof FlightApiError && error.code === "rate_limited") {
      return errorResponse(
        "rate_limited",
        "Live flight data is busy right now. Please try again in a few minutes.",
      );
    }
    if (!(error instanceof FlightApiError)) {
      console.error("Unexpected error in /api/flight:", error);
    }
    return errorResponse(
      "upstream_error",
      "We couldn't get live flight data right now. Please try again soon.",
    );
  }
}
