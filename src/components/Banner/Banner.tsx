import styles from "./Banner.module.css";

type BannerProps = {
  /** accent = wait / heads-up, success = go, danger = delay or problem */
  tone: "accent" | "success" | "danger";
  children: React.ReactNode;
};

/**
 * Figma instruction banner ("Hold at waiting lot · At passport control").
 * It has role="status" so a screen reader announces it when the text changes.
 * Only put milestones here, never something that changes every second.
 */
export function Banner({ tone, children }: BannerProps) {
  return (
    <p className={`${styles.banner} ${styles[tone]}`} role="status">
      <span className={styles.dot} aria-hidden="true" />
      {children}
    </p>
  );
}
