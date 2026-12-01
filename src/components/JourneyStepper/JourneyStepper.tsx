import { MILESTONES, MILESTONE_LABELS, type Milestone } from "@/lib/trip";
import styles from "./JourneyStepper.module.css";

/**
 * Figma "Passenger journey": In air → Landed → Immigration → Baggage → At curb.
 * An ordered list, with aria-current="step" on the current milestone, so a
 * screen reader hears "step 3 of 5, Immigration, current step".
 */
export function JourneyStepper({ current }: { current: Milestone }) {
  const currentIndex = MILESTONES.indexOf(current);

  return (
    <ol className={styles.steps}>
      {MILESTONES.map((milestone, index) => {
        const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "todo";
        return (
          <li
            key={milestone}
            className={`${styles.step} ${styles[state]}`}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className={styles.marker} aria-hidden="true">
              {state === "done" ? "✓" : index + 1}
            </span>
            <span className={styles.label}>
              {MILESTONE_LABELS[milestone]}
              {state === "done" ? <span className="visually-hidden"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
