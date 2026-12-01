import styles from "./Card.module.css";

type CardProps = {
  /** Small uppercase label in the top-left corner, for example "Time to pickup". */
  label?: string;
  /** Something small in the top-right corner, for example a badge. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** Figma "Surface card": the raised panel most content sits on. */
export function Card({ label, aside, className, children }: CardProps) {
  return (
    <div className={`${styles.card} ${className ?? ""}`}>
      {label || aside ? (
        <div className={styles.head}>
          {label ? <p className="micro">{label}</p> : <span />}
          {aside}
        </div>
      ) : null}
      {children}
    </div>
  );
}
