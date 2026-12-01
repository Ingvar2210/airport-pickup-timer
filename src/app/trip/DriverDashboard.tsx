"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner } from "@/components/Banner";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Countdown } from "@/components/Countdown";
import { JourneyStepper } from "@/components/JourneyStepper";
import { StatusBadge } from "@/components/StatusBadge";
import { TerminalDoors } from "@/components/TerminalDoors";
import { type Flight, bestArrivalTime } from "@/lib/flight/types";
import { useFlight, useNow, useSharedMilestone } from "@/lib/hooks";
import { currentMilestone, driverInstruction, flightBadge } from "@/lib/instructions";
import { MILESTONE_LABELS, type Trip, formatClock, pickupTime, tripToQuery, walkOutMinutes } from "@/lib/trip";
import { FlightMessage } from "./FlightMessage";
import styles from "./trip.module.css";

/** Figma "Driver dashboard". */
export function DriverDashboard({ trip }: { trip: Trip }) {
  const router = useRouter();
  const { state, retry } = useFlight(trip.flight);
  const [shareMessage, setShareMessage] = useState("");

  const query = tripToQuery(trip);
  const passengerHref = `/trip/passenger?${query}`;
  const setupHref = `/?${query}`;

  function changeDoor(door: string) {
    // Keep the door in the URL, so the share link and a page reload both keep it.
    router.replace(`/trip?${tripToQuery({ ...trip, door })}`, { scroll: false });
  }

  async function share() {
    const url = `${window.location.origin}${passengerHref}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Pickup for ${trip.flight}`, url });
        setShareMessage("Link shared.");
      } else {
        await navigator.clipboard.writeText(url);
        setShareMessage("Link copied. Send it to your passenger.");
      }
    } catch {
      setShareMessage(`Copy this link and send it to your passenger: ${url}`);
    }
  }

  return (
    <main id="main" className={styles.main}>
      <div className={styles.titleRow}>
        <div>
          <h1 className={styles.title}>Driver dashboard</h1>
          <p className={styles.subtitle}>
            {trip.flight}
            {state.kind === "ok" && state.flight.origin.airport
              ? ` · ${state.flight.origin.airport} → Keflavík`
              : " → Keflavík"}
          </p>
        </div>
        <div className={styles.actions}>
          <Button variant="secondary" href={passengerHref} icon="↗">
            Passenger view
          </Button>
          <Button variant="secondary" href={setupHref}>
            Trip details
          </Button>
        </div>
      </div>

      {state.kind === "ok" ? (
        <FlightPanels trip={trip} flight={state.flight} source={state.source} />
      ) : (
        <FlightMessage state={state} flight={trip.flight} onRetry={retry} setupHref={setupHref} />
      )}

      <div className={styles.split}>
        <Card label="KEF · Pickup door">
          <TerminalDoors value={trip.door} onChange={changeDoor} />
        </Card>
        <Card label={[trip.car, trip.colour].filter(Boolean).join(" · ") || "Your car"}>
          <div className={styles.carRow}>
            <p className={styles.muted}>{trip.driver || "Add your name in Trip details"}</p>
            {trip.plate ? <p className={styles.plate}>{trip.plate}</p> : null}
          </div>
          <Button onClick={share} fullWidth>
            Share link
          </Button>
          <p role="status" className={styles.caption}>
            {shareMessage}
          </p>
        </Card>
      </div>

      <footer className={styles.footer}>
        <p className="micro">Safety first · Check updates only while parked</p>
        <p className={styles.caption}>Estimate, not a parking limit.</p>
      </footer>
    </main>
  );
}

/** The instruction banner, countdown, flight card and journey, once the flight has loaded. */
function FlightPanels({ trip, flight, source }: { trip: Trip; flight: Flight; source: "live" | "mock" }) {
  const now = useNow();
  const [tapped] = useSharedMilestone(trip.flight);

  const arrival = new Date(bestArrivalTime(flight));
  const pickup = pickupTime(arrival.toISOString(), trip);
  const milestone = currentMilestone(flight, tapped);
  const instruction = driverInstruction(flight, milestone, arrival, trip.door);
  const secondsLeft = now === null ? null : Math.max(0, (pickup.getTime() - now) / 1000);

  // The ring shows how much of the wait is left since the page was opened.
  const [totalSeconds, setTotalSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (totalSeconds === null && secondsLeft !== null) setTotalSeconds(Math.max(secondsLeft, 60));
  }, [totalSeconds, secondsLeft]);

  return (
    <>
      <Banner tone={instruction.tone}>{instruction.text}</Banner>

      <div className={styles.split}>
        <Card
          label="Time to pickup"
          aside={<span className={`micro ${styles.live}`}>{source === "live" ? "Live estimate" : "Demo data"}</span>}
        >
          {secondsLeft === null ? (
            <p className={styles.message}>Starting timer…</p>
          ) : (
            <Countdown
              size="large"
              secondsLeft={secondsLeft}
              totalSeconds={totalSeconds ?? secondsLeft}
              label="Estimated pickup in"
            />
          )}
          <p className={styles.caption}>
            Pickup at {formatClock(pickup)}: lands {formatClock(arrival)}, plus {walkOutMinutes(trip)} min to walk out
          </p>
        </Card>

        <Card label="Arriving flight" aside={<StatusBadge status={flightBadge(flight)} />}>
          <div>
            <p className={styles.flightNumber}>{flight.number}</p>
            <p className={styles.muted}>{flight.airline ?? "Unknown airline"}</p>
          </div>
          <dl className={styles.facts}>
            <div>
              <dt className="micro">Passenger</dt>
              <dd>{trip.passengerType === "international" ? "International" : "Domestic"}</dd>
            </div>
            <div>
              <dt className="micro">Luggage</dt>
              <dd>{trip.luggage === "checked" ? "Checked" : "Carry-on"}</dd>
            </div>
            <div>
              <dt className="micro">Lands</dt>
              <dd>{formatClock(arrival)}</dd>
            </div>
            <div>
              <dt className="micro">Baggage belt</dt>
              <dd>{flight.arrival.baggage ?? "Not yet"}</dd>
            </div>
          </dl>
          <div className={styles.milestone}>
            <p className="micro">Current milestone</p>
            <p className={styles.milestoneName}>{MILESTONE_LABELS[milestone]}</p>
          </div>
        </Card>
      </div>

      <Card label="Passenger journey" aside={<span className="micro">Updated by your passenger</span>}>
        <JourneyStepper current={milestone} />
      </Card>
    </>
  );
}
