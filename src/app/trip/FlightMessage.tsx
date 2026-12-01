"use client";

import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import type { FlightState } from "@/lib/hooks";
import styles from "./trip.module.css";

/**
 * The loading and error states for a flight, shared by the driver and passenger pages.
 * Every API call needs these (AGENTS.md).
 */
export function FlightMessage({
  state,
  flight,
  onRetry,
  setupHref,
}: {
  state: Exclude<FlightState, { kind: "ok" }>;
  flight: string;
  onRetry: () => void;
  setupHref: string;
}) {
  if (state.kind === "loading") {
    return (
      <Card>
        <p role="status" className={styles.message}>
          Looking up flight {flight}…
        </p>
      </Card>
    );
  }

  const titles: Record<typeof state.error, string> = {
    not_found: `We couldn't find flight ${flight}`,
    not_to_kef: `${flight} doesn't land at Keflavík`,
    invalid_number: "That isn't a flight number",
    rate_limited: "Too many flight lookups",
    upstream_error: "The flight service isn't answering",
    network: "You seem to be offline",
  };
  // Trying again won't help when the number itself is wrong.
  const canRetry = state.error === "rate_limited" || state.error === "upstream_error" || state.error === "network";

  return (
    <Card>
      <div role="alert" className={styles.message}>
        <h2 className={styles.messageTitle}>{titles[state.error]}</h2>
        <p>{state.message}</p>
      </div>
      <div className={styles.actions}>
        {canRetry ? <Button onClick={onRetry}>Try again</Button> : null}
        <Button variant="secondary" href={setupHref}>
          Change flight
        </Button>
      </div>
    </Card>
  );
}
