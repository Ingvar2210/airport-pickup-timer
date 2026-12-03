import { useId } from "react";
import fieldStyles from "@/components/TextField/TextField.module.css";
import styles from "./TextArea.module.css";

type TextAreaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  label: string;
  hint?: string;
  error?: string;
};

/** A text field with several lines. Looks and works like TextField. */
export function TextArea({ label, hint, error, ...props }: TextAreaProps) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ");

  return (
    <div className={fieldStyles.field}>
      <label className="micro" htmlFor={id}>
        {label}
      </label>
      <textarea
        rows={4}
        {...props}
        id={id}
        className={`${styles.area} ${error ? styles.invalid : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {error ? (
        <p id={`${id}-error`} className={fieldStyles.error}>
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className={fieldStyles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
