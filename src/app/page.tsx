import { SiteHeader } from "@/components/SiteHeader";
import { type SearchParams, toURLSearchParams, tripFromParams } from "@/lib/trip";
import { SetupForm } from "./SetupForm";
import styles from "./page.module.css";

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  // "Trip details" on the dashboard links back here with the trip in the URL, so the form is pre-filled.
  const initial = tripFromParams(toURLSearchParams(await searchParams));

  return (
    <>
      <SiteHeader>Curbside, without the guesswork</SiteHeader>
      <main id="main" className={styles.main}>
        <div className={styles.intro}>
          <p className={`micro ${styles.eyebrow}`}>01 / Pickup setup</p>
          <h1 className={styles.title}>A smoother arrival starts here.</h1>
          <p className={styles.lead}>One flight. One shared timer. A perfectly timed pickup at Keflavík.</p>
        </div>
        <SetupForm initial={initial} />
      </main>
    </>
  );
}
