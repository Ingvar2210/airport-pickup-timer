import styles from "./BoardingPass.module.css";

type BoardingPassProps = {
  /** Figma "Driver name" */
  driver: string;
  /** Figma "Flight" */
  flight: string;
  /** Figma "Status" line under the name, shown when Show status is on. */
  status?: string;
  /** Figma "Vehicle" */
  vehicle: string;
  /** Figma "Color" */
  colour: string;
  /** Figma "Terminal" */
  terminal: string;
  /** Figma "Door": where to meet, for example "Door 4" or a pickup point's name. "" if not chosen. */
  door: string;
  /** Figma "License plate" */
  plate: string;
};

/** Figma "Modular boarding pass": helps the passenger spot the right car at the curb. */
export function BoardingPass({
  driver,
  flight,
  status,
  vehicle,
  colour,
  terminal,
  door,
  plate,
}: BoardingPassProps) {
  return (
    <section className={styles.pass} aria-label="Your curbside pass">
      <div className={styles.top}>
        <div className={styles.head}>
          <p className={`micro ${styles.eyebrow}`}>Your curbside pass</p>
          <p className="micro">{flight}</p>
        </div>
        <p className={styles.name}>{driver || "Your driver"}</p>
        {status ? <p className={styles.status}>{status}</p> : null}
        <dl className={styles.grid}>
          <div>
            <dt className="micro">Vehicle</dt>
            <dd>{vehicle || "Not set"}</dd>
          </div>
          <div>
            <dt className="micro">Colour</dt>
            <dd>{colour || "Not set"}</dd>
          </div>
        </dl>
      </div>
      <dl className={`${styles.grid} ${styles.bottom}`}>
        <div>
          <dt className="micro">Meet at</dt>
          <dd>
            {terminal} <span className={styles.door}>{door || "Place not chosen"}</span>
          </dd>
        </div>
        <div>
          <dt className="micro">Licence plate</dt>
          <dd className={styles.plate}>{plate || "Not set"}</dd>
        </div>
      </dl>
    </section>
  );
}
