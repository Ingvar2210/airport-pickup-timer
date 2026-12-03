import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { planDrive } from "@/lib/drive/planDrive";
import { normalizeFlightNumber } from "@/lib/flight/flightNumber";
import { getFlight } from "@/lib/flight/getFlight";
import { bestArrivalTime } from "@/lib/flight/types";
import { PARKING_MINUTES, leaveAt, minutesUntil } from "@/lib/leaveTime";
import { isInIceland } from "@/lib/places";
import { formatClock, pickupTime, walkOutMinutes } from "@/lib/trip";

/**
 * Our MCP server: lets an AI assistant, such as Claude, use our live data.
 *
 * Permissions: the tools can only READ. They can't change a trip, they can't
 * see who the passengers are, and they never return an API key. Every lookup
 * uses the same caches as the website.
 */

/** A problem the assistant can explain to the user. */
class ToolProblem extends Error {}

/** Runs a tool and turns the result, or the problem, into an MCP answer. */
async function answer(run: () => Promise<Record<string, unknown>>) {
  try {
    const text = JSON.stringify(await run(), null, 2);
    return { content: [{ type: "text" as const, text }] };
  } catch (error) {
    // Only show messages we wrote ourselves: others could contain details we don't want to share.
    const text = error instanceof ToolProblem ? error.message : "Live data isn't available right now.";
    return { content: [{ type: "text" as const, text }], isError: true };
  }
}

async function findKefFlight(input: string) {
  const number = normalizeFlightNumber(input);
  if (!number) throw new ToolProblem("That isn't a flight number. Use one like FI614 or EZY3315.");

  const { flight, source, provider } = await getFlight(number);
  if (!flight) throw new ToolProblem(`Flight ${number} wasn't found.`);
  if (flight.arrival.iata !== "KEF") throw new ToolProblem(`${number} doesn't land at Keflavík.`);
  return { flight, source, provider };
}

const flightNumber = z.string().max(12).describe("Flight number, for example FI614 or EZY3315");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

export function createMcpServer() {
  const server = new McpServer({ name: "airport-pickup-iceland", version: "1.0.0" });

  server.registerTool(
    "get_flight_status",
    {
      title: "Get flight status",
      description: "Live status of a flight landing at Keflavík Airport (KEF), Iceland. Times are Iceland time (UTC).",
      inputSchema: { flight: flightNumber },
      annotations: readOnly,
    },
    ({ flight: input }) =>
      answer(async () => {
        const { flight, source, provider } = await findKefFlight(input);
        return {
          flight: flight.number,
          airline: flight.airline,
          from: flight.origin.airport,
          status: flight.status,
          scheduled: flight.arrival.scheduled,
          estimated: flight.arrival.estimated,
          landed: flight.arrival.actual,
          delayMinutes: flight.arrival.delayMinutes,
          gate: flight.arrival.gate,
          baggageBelt: flight.arrival.baggage,
          dataFrom: provider === "kef" ? "Keflavík Airport (Isavia)" : provider,
          isLiveData: source === "live",
        };
      }),
  );

  server.registerTool(
    "get_leave_time",
    {
      title: "Get leave time",
      description:
        "When a driver should leave to pick someone up at Keflavík Airport. Combines the flight, " +
        "live traffic and the weather on the road. Ask the user where they start from.",
      inputSchema: {
        flight: flightNumber,
        lat: z.number().min(-90).max(90).describe("Latitude of the start, for example 64.1466 for Reykjavík"),
        lon: z.number().min(-180).max(180).describe("Longitude of the start, for example -21.9426 for Reykjavík"),
        passengerType: z
          .enum(["international", "domestic"])
          .default("international")
          .describe("International passengers go through passport control"),
        luggage: z.enum(["carry-on", "checked"]).default("checked"),
      },
      annotations: readOnly,
    },
    ({ flight: input, lat, lon, passengerType, luggage }) =>
      answer(async () => {
        if (!isInIceland({ lat, lon })) throw new ToolProblem("The drive has to start in Iceland.");
        const { flight, source } = await findKefFlight(input);
        if (flight.status === "cancelled" || flight.status === "diverted") {
          throw new ToolProblem(`${flight.number} is ${flight.status}. Don't leave yet: contact the passenger.`);
        }

        const plan = await planDrive({ lat, lon });
        const arrival = bestArrivalTime(flight);
        const pickup = pickupTime(arrival, { passengerType, luggage });
        const leave = leaveAt(pickup, plan.adjustedDurationMinutes);
        return {
          flight: flight.number,
          leaveAt: formatClock(leave),
          leaveAtIso: leave.toISOString(),
          minutesUntilLeaving: minutesUntil(Date.now(), leave), // negative means late
          passengerOutsideAt: formatClock(pickup),
          lands: formatClock(new Date(arrival)),
          walkOutMinutes: walkOutMinutes({ passengerType, luggage }),
          driveMinutes: plan.drive.durationMinutes,
          extraWeatherMinutes: plan.adjustedDurationMinutes - plan.drive.durationMinutes,
          weatherReasons: plan.weatherDelay.reasons,
          parkingMinutes: PARKING_MINUTES,
          warnings: plan.warnings,
          isLiveData: source === "live" && plan.drive.source === "live" && plan.weather?.source !== "mock",
        };
      }),
  );

  return server;
}
