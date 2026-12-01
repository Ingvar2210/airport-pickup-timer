import Link from "next/link";
import styles from "./SiteHeader.module.css";

/** Figma app header: APT logo and name on the left, a short status or tagline on the right. */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">
            APT
          </span>
          Airport Pickup Timer
        </Link>
        {children ? <div className={styles.aside}>{children}</div> : null}
      </div>
    </header>
  );
}
