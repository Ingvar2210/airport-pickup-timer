import { useId } from "react";
import styles from "./SegmentedControl.module.css";

type Option<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  /** The group name shown above the options (a <legend>). */
  legend: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Hide the legend visually but keep it for screen readers. */
  hideLegend?: boolean;
};

/**
 * Figma "Interactive controls" (Passenger type, Luggage, Terminal doors).
 * Built from real radio buttons, so arrow keys, Tab and screen readers
 * work without any extra code. The radios are hidden and the labels are styled.
 */
export function SegmentedControl<T extends string>({
  legend,
  options,
  value,
  onChange,
  hideLegend,
}: SegmentedControlProps<T>) {
  const name = useId();

  return (
    <fieldset className={styles.group}>
      <legend className={hideLegend ? "visually-hidden" : `micro ${styles.legend}`}>{legend}</legend>
      <div className={styles.options}>
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input
              className={styles.radio}
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className={styles.text}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
