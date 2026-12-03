import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/lib/mcp/server";

/**
 * The address of our MCP server: https://airport-pickup-iceland.vercel.app/api/mcp
 *
 * Stateless: every request gets its own server, so nothing about a user is
 * remembered and it works on any of Vercel's server copies.
 */
export async function POST(request: Request) {
  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // no sessions
    enableJsonResponse: true, // one plain JSON answer, no open stream
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

/** MCP clients may try to open a stream (GET) or end a session (DELETE). We have neither. */
function notAllowed() {
  return new Response("Use POST with an MCP client.", { status: 405, headers: { Allow: "POST" } });
}
export const GET = notAllowed;
export const DELETE = notAllowed;
