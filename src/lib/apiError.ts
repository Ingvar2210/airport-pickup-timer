/**
 * The error our API clients throw when an outside service fails.
 * Routes turn the code into an HTTP status and a friendly message.
 */
export type ApiErrorCode = "rate_limited" | "upstream_error";

export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** fetch() with a timeout, turning network failures into an ApiError. */
export async function fetchJson(url: URL, service: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store", // our own cache decides when to call again
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ApiError("upstream_error", `Could not reach ${service}.`);
  }

  if (response.status === 429) {
    throw new ApiError("rate_limited", `${service} rate limit reached.`);
  }
  if (!response.ok) {
    // Log the status only: the URL contains the key.
    console.error(`${service} responded with HTTP ${response.status}`);
    throw new ApiError("upstream_error", `${service} returned an error.`);
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError("upstream_error", `${service} sent an unreadable response.`);
  }
}
