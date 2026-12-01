import Link from "next/link";
import styles from "./SiteHeader.module.css";

/** App header: the APICE logo and "Airport Pickup Iceland" on the left, a short status or tagline on the right. */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">
            APICE
          </span>
          Airport Pickup Iceland
        </Link>
        {children ? <div className={styles.aside}>{children}</div> : null}
      </div>
    </header>
  );
}
