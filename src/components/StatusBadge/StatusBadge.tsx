import styles from "./StatusBadge.module.css";

/**
 * Figma "State": In flight / Landed / Customs / Baggage / At curb.
 * "scheduled", "delayed" and "cancelled" are code-only additions for
 * flight status. TODO: add them to the Figma component too.
 */
export type BadgeStatus =
  | "in-flight"
  | "landed"
  | "customs"
  | "baggage"
  | "curb"
  | "scheduled"
  | "delayed"
  | "cancelled";

const LABELS: Record<BadgeStatus, string> = {
  "in-flight": "In flight",
  landed: "Landed",
  customs: "Customs",
  baggage: "Baggage",
  curb: "At curb",
  scheduled: "Scheduled",
  delayed: "Delayed",
  cancelled: "Cancelled",
};

const TONES: Record<BadgeStatus, "neutral" | "success" | "accent" | "danger" | "solid"> = {
  "in-flight": "neutral",
  scheduled: "neutral",
  landed: "success",
  customs: "accent",
  baggage: "accent",
  curb: "solid",
  delayed: "danger",
  cancelled: "danger",
};

/** Figma "Status badge". Always shows a text label, never colour alone. */
export function StatusBadge({ status }: { status: BadgeStatus }) {
  return (
    <span className={`${styles.badge} ${styles[TONES[status]]}`}>
      <span className={styles.dot} aria-hidden="true" />
      {LABELS[status]}
    </span>
  );
}
