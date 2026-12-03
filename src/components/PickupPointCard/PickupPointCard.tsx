import { type PickupPoint, photoUrl } from "@/lib/pickupPoints/types";
import styles from "./PickupPointCard.module.css";

/** Where to meet: shown to the passenger, and in the CMS list. */
export function PickupPointCard({ point, headingLevel = 2 }: { point: PickupPoint; headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const;
  const photo = photoUrl(point);

  return (
    <div className={styles.point}>
      {photo && point.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- our own photo, already made small before upload
        <img className={styles.photo} src={photo} alt={point.photo.alt} />
      ) : null}
      <div className={styles.text}>
        <Heading className={styles.name}>{point.name}</Heading>
        <p className={styles.place}>{point.place}</p>
        <p className={styles.instructions}>{point.instructions}</p>
      </div>
    </div>
  );
}
