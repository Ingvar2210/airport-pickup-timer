import { useId } from "react";
import styles from "./TextField.module.css";

type TextFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> & {
  /** Figma "Label": always visible above the field, never a placeholder. */
  label: string;
  /** Help text under the field. */
  hint?: string;
  /** Figma "State = Error": the message to show. Sets aria-invalid. */
  error?: string;
  /** Small label inside the field on the right, for example "Arrival flight". */
  trailing?: string;
  /** Use the mono font, for flight numbers and plates. */
  mono?: boolean;
  /** Lets the form move focus here after a failed submit. (React 19 passes ref as a normal prop.) */
  ref?: React.Ref<HTMLInputElement>;
};

/** Figma "Flight input" (any text field). 48px high, 8px radius. */
export function TextField({ label, hint, error, trailing, mono, ref, ...inputProps }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : "", hint ? hintId : ""].filter(Boolean).join(" ");

  return (
    <div className={styles.field}>
      <label className={`micro ${styles.label}`} htmlFor={id}>
        {label}
      </label>
      <div className={`${styles.box} ${error ? styles.invalid : ""}`}>
        <input
          {...inputProps}
          ref={ref}
          id={id}
          className={`${styles.input} ${mono ? styles.mono : ""}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        />
        {trailing ? (
          <span className={`micro ${styles.trailing}`} aria-hidden="true">
            {trailing}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
