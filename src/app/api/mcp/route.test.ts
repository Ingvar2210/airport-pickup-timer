import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "./route";

/** A real MCP client, connected to our route without a network. */
async function connect() {
  const handlers: Record<string, (request: Request) => Promise<Response> | Response> = { GET, POST, DELETE };
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL("http://test/api/mcp"), {
      fetch: async (url, init) => {
        const request = new Request(url, init);
        return handlers[request.method](request);
      },
    }),
  );
  return client;
}

async function callTool(name: string, args: Record<string, unknown>) {
  const client = await connect();
  const result = await client.callTool({ name, arguments: args });
  const [{ text }] = result.content as { text: string }[];
  return { isError: result.isError ?? false, text };
}

const REYKJAVIK = { lat: 64.1466, lon: -21.9426 };

describe("MCP server", () => {
  beforeEach(() => {
    // Mock data for all three services.
    vi.stubEnv("FLIGHT_API_MOCK", "1");
    vi.stubEnv("MAPBOX_MOCK", "1");
    vi.stubEnv("WEATHER_MOCK", "1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("offers only read-only tools", async () => {
    const { tools } = await (await connect()).listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(["get_flight_status", "get_leave_time"]);
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    }
  });

  it("returns a flight's status, and says when the data isn't live", async () => {
    const { isError, text } = await callTool("get_flight_status", { flight: "fi 205" });
    expect(isError).toBe(false);
    expect(JSON.parse(text)).toMatchObject({ flight: "FI205", delayMinutes: 45, isLiveData: false });
  });

  it("works out when to leave", async () => {
    const { text } = await callTool("get_leave_time", { flight: "FI615", ...REYKJAVIK });
    const result = JSON.parse(text);
    expect(result).toMatchObject({ flight: "FI615", walkOutMinutes: 45, parkingMinutes: 5 });
    // Lands in 75 min. Leave = landing + walk-out − drive − weather − parking.
    const expected = 75 + 45 - result.driveMinutes - result.extraWeatherMinutes - 5;
    expect(Math.abs(result.minutesUntilLeaving - expected)).toBeLessThanOrEqual(1);
  });

  it("explains problems instead of making something up", async () => {
    expect(await callTool("get_flight_status", { flight: "hello" })).toMatchObject({ isError: true });
    expect((await callTool("get_flight_status", { flight: "FI1" })).text).toContain("wasn't found");
    expect((await callTool("get_leave_time", { flight: "FI999", ...REYKJAVIK })).text).toContain("cancelled");
    expect((await callTool("get_leave_time", { flight: "FI615", lat: 51.5, lon: -0.1 })).text).toContain("Iceland");
  });

  it("rejects input that doesn't fit", async () => {
    expect((await callTool("get_leave_time", { flight: "FI615", lat: "north", lon: 0 })).isError).toBe(true);
  });

  it("never shows internal errors or keys", async () => {
    vi.stubEnv("MAPBOX_MOCK", "");
    vi.stubEnv("MAPBOX_TOKEN", "secret-token");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("failed with secret-token")));
    const { isError, text } = await callTool("get_leave_time", { flight: "FI615", ...REYKJAVIK });
    vi.unstubAllGlobals();
    expect(isError).toBe(true);
    expect(text).toBe("Live data isn't available right now.");
  });

  it("only accepts POST", () => {
    expect(GET().status).toBe(405);
    expect(DELETE().status).toBe(405);
  });
});
