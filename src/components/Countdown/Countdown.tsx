import { formatCountdown } from "@/lib/trip";
import styles from "./Countdown.module.css";

type CountdownProps = {
  /** Figma "Size": Large (ring, driver dashboard) / Small (bar, passenger view) */
  size: "large" | "small";
  secondsLeft: number;
  /** The full length of the wait, to draw how much of the ring is left. */
  totalSeconds: number;
  /** Shown above the digits, for example "Estimated pickup in". */
  label: string;
};

/**
 * Figma "Countdown". Only draws the time it is given; the page ticks it.
 * The digits change every second, so they are not a live region. The page
 * announces milestones instead (see the accessibility skill).
 */
export function Countdown({ size, secondsLeft, totalSeconds, label }: CountdownProps) {
  const fraction = totalSeconds > 0 ? Math.min(1, Math.max(0, secondsLeft / totalSeconds)) : 0;
  const time = formatCountdown(secondsLeft);
  const hasHours = time.split(":").length === 3;

  if (size === "small") {
    return (
      <div className={styles.small}>
        <p className={styles.digitsSmall}>
          <span className="visually-hidden">{label}: </span>
          {time}
        </p>
        <div className={styles.bar} aria-hidden="true">
          <div className={styles.barFill} style={{ width: `${fraction * 100}%` }} />
        </div>
      </div>
    );
  }

  // A circle with radius 45 has a circumference of 2πr ≈ 282.7.
  const circumference = 2 * Math.PI * 45;
  return (
    <div className={styles.large}>
      <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden="true">
        <circle className={styles.track} cx="50" cy="50" r="45" />
        <circle
          className={styles.progress}
          cx="50"
          cy="50"
          r="45"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
        />
      </svg>
      <div className={styles.center}>
        <p className="micro">{label}</p>
        {/* Over an hour has 2 more characters, so it gets a smaller size to fit in the ring. */}
        <p className={`${styles.digits} ${hasHours ? styles.digitsLong : ""}`}>{time}</p>
        <p className={`micro ${styles.unit}`} aria-hidden="true">
          {hasHours ? "hr : min : sec" : "min : sec"}
        </p>
      </div>
    </div>
  );
}
