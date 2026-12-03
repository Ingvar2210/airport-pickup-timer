"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCreative, type ApiSimulation } from "@/lib/creativeMode";
import type { FlightStatus } from "@/lib/flight/types";
import type { Milestone } from "@/lib/trip";
import styles from "./DevPanel.module.css";

const STATUSES: FlightStatus[] = ["scheduled", "active", "landed", "cancelled", "incident", "diverted", "unknown"];
const MILESTONES: Milestone[] = ["in-air", "landed", "immigration", "baggage", "curb"];
/** The big buttons: one for each step of the passenger's journey. */
const STEPS: { milestone: Milestone; label: string }[] = [
  { milestone: "in-air", label: "In air" },
  { milestone: "landed", label: "Landed" },
  { milestone: "immigration", label: "Passport" },
  { milestone: "baggage", label: "Baggage" },
  { milestone: "curb", label: "At the curb" },
];

/** A ready-made trip, so the panel always has a page to change. */
const DEMO_TRIP = "id=presenta01&flight=FI615&driver=Alex+Morgan&car=Toyota+Prius&colour=Silver&plate=AB+123";

const APIS: ApiSimulation[] = ["live", "loading", "offline", "error"];

/**
 * Creative Mode controls, for trying out delays, cancellations and times.
 * Only in development: layout.tsx leaves it out of the public site.
 * Hide keeps the settings, Reset goes back to live data.
 */
export function DevPanel() {
  const { settings, edit, open, closeAndReset, jumpMinutes, pauseClock, resumeClock } = useCreative();
  const [visible, setVisible] = useState(false);
  const [notification, setNotification] = useState("");
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const launchRef = useRef<HTMLButtonElement>(null);

  // A made-up drive, so the demo works without a location.
  const driveMinutes = settings.driveMinutes ?? 45;

  function hide() {
    setVisible(false);
    setNotification("");
    requestAnimationFrame(() => launchRef.current?.focus());
  }

  function reset() {
    closeAndReset();
    hide();
  }

  useEffect(() => {
    if (!visible) return;
    closeRef.current?.focus();
    function keyDown(event: KeyboardEvent) {
      if (event.key === "Escape") hide();
    }
    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [visible]);

  return (
    <>
      <button
        ref={launchRef}
        type="button"
        className={styles.launch}
        hidden={visible}
        onClick={() => { open(); setVisible(true); }}
        aria-expanded={visible}
        aria-controls="creative-controls"
      >
        {settings.enabled ? "DEV · Creative active" : "DEV"}
      </button>
      {visible ? (
        <aside id="creative-controls" className={styles.panel} aria-label="Developer creative controls">
          <div className={styles.top}>
            <div><p className="micro">Local-only sandbox</p><h2>Creative Mode</h2></div>
            <div className={styles.actions}>
              <button ref={closeRef} type="button" onClick={hide}>Hide</button>
              <button type="button" onClick={reset}>Reset</button>
            </div>
          </div>
          <p className={styles.notice} role="status">Overrides apply only in this browser tab. Refresh the page or press Reset to go back to live data. Nothing is sent to other users.</p>
          {pathname.startsWith("/trip") ? null : (
            <p className={styles.notice}>This page doesn&apos;t change. Open the driver or passenger page below.</p>
          )}
          <div className={styles.links}>
            <Link href={`/trip?${DEMO_TRIP}`}>Driver page</Link>
            <Link href={`/trip/passenger?${DEMO_TRIP}`}>Passenger page</Link>
          </div>
          <h3>Passenger</h3>
          <div className={styles.actions}>
            {STEPS.map(({ milestone, label }) => (
              <button
                key={milestone}
                type="button"
                aria-pressed={settings.milestone === milestone}
                onClick={() =>
                  milestone === "in-air"
                    ? edit({ mode: "fictional", milestone, status: "active", delayMinutes: 0, driveMinutes })
                    : // After landing the driver is already at the airport, so there is no drive left.
                      edit({ mode: "fictional", milestone, status: "landed", driveMinutes: null })
                }
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.top}><h3>Time machine</h3><span className="micro">{settings.frozenNow === null ? "Running" : "Paused"}</span></div>
          <div className={styles.actions}>
            <button type="button" onClick={() => jumpMinutes(-15)}>−15 min</button>
            <button type="button" onClick={() => jumpMinutes(15)}>+15 min</button>
            <button type="button" onClick={() => jumpMinutes(60)}>+1 hour</button>
            <button type="button" onClick={settings.frozenNow === null ? pauseClock : resumeClock}>{settings.frozenNow === null ? "Pause" : "Resume"}</button>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={() => edit({ mode: "fictional", milestone: "in-air", status: "cancelled", delayMinutes: 0 })}>Cancelled</button>
            <button type="button" onClick={() => edit({ mode: "fictional", milestone: "in-air", status: "active", delayMinutes: 45, driveMinutes })}>Delayed 45 min</button>
            <button type="button" onClick={() => setNotification("Developer test alert triggered locally — no push notification was sent.")}>Test alert</button>
          </div>
          {notification ? <p role="status" className={styles.notice}>{notification}</p> : null}
          <details className={styles.more}>
            <summary>More settings</summary>
            <div className={styles.fields}>
              <label>Flight source
                <select value={settings.mode} onChange={(e) => edit({ mode: e.target.value as "live" | "fictional" })}>
                  <option value="fictional">Fictional / manual flight</option>
                  <option value="live">Real KEF flight</option>
                </select>
              </label>
              <label>Flight number
                <input value={settings.flightNumber} maxLength={12} onChange={(e) => edit({ flightNumber: e.target.value.toUpperCase() })} />
              </label>
              <p className={styles.help}>To view a real flight, enter its number on the main Setup screen. The flight number here controls the fictional preview.</p>
              {settings.mode === "fictional" ? <>
                <label>Airline <input value={settings.airline} onChange={(e) => edit({ airline: e.target.value })}/></label>
                <label>Origin <input value={settings.origin} onChange={(e) => edit({ origin: e.target.value })}/></label>
                <label>Flight status
                  <select value={settings.status} onChange={(e) => edit({ status: e.target.value as FlightStatus })}>
                    {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
                <label>Scheduled arrival in minutes
                  <input type="number" min="-1440" max="1440" value={settings.scheduledMinutes} onChange={(e) => edit({ scheduledMinutes: Number(e.target.value) || 0 })}/>
                </label>
                <label>Gate <input value={settings.gate} onChange={(e) => edit({ gate: e.target.value })}/></label>
                <label>Baggage belt <input value={settings.baggage} onChange={(e) => edit({ baggage: e.target.value })}/></label>
              </> : null}
              <label>Extra delay (minutes)
                <input type="number" min="0" max="1440" value={settings.delayMinutes} onChange={(e) => edit({ delayMinutes: Math.max(0, Number(e.target.value) || 0) })}/>
              </label>
              <label>Travel time (minutes; empty = real traffic)
                <input type="number" min="0" max="1440" value={settings.driveMinutes ?? ""} onChange={(e) => edit({ driveMinutes: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) })}/>
              </label>
              <label>Passenger milestone
                <select value={settings.milestone ?? ""} onChange={(e) => edit({ milestone: e.target.value ? e.target.value as Milestone : null })}>
                  <option value="">Use passenger updates</option>
                  {MILESTONES.map((step) => <option key={step} value={step}>{step}</option>)}
                </select>
              </label>
              <label>Simulate API state
                <select value={settings.api} onChange={(e) => edit({ api: e.target.value as ApiSimulation })}>
                  {APIS.map((kind) => <option key={kind} value={kind}>{kind === "live" ? "Normal response" : kind}</option>)}
                </select>
              </label>
            </div>
          </details>
        </aside>
      ) : null}
    </>
  );
}
