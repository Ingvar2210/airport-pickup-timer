import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import styles from "./trip.module.css";

/** Empty state: the link is missing the flight number or it is broken. */
export function NoTrip() {
  return (
    <main id="main" className={`${styles.main} ${styles.narrow}`}>
      <Card>
        <h1 className={styles.messageTitle}>This pickup link is incomplete</h1>
        <p className={styles.muted}>It doesn&apos;t have a valid flight number. Ask your driver to send it again, or set up a new pickup.</p>
        <Button href="/">Set up a pickup</Button>
      </Card>
    </main>
  );
}
