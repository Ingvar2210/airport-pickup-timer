import { SegmentedControl } from "@/components/SegmentedControl";
import { DOORS } from "@/lib/trip";
import styles from "./TerminalDoors.module.css";

type TerminalDoorsProps = {
  /** Figma "Selected": the chosen door, "1" to "5", or "" for none. */
  value: string;
  onChange: (door: string) => void;
};

/** Figma "Terminal doors": pick the exit door at KEF, with the meeting point shown beside it. */
export function TerminalDoors({ value, onChange }: TerminalDoorsProps) {
  return (
    <div className={styles.wrap}>
      <SegmentedControl
        legend="Pickup door"
        options={DOORS.map((door) => ({ value: door, label: door }))}
        value={value}
        onChange={onChange}
        hideLegend
      />
      <p className={styles.meeting}>
        <span className="micro">Meeting point</span>
        <strong className={styles.door}>{value ? `Door ${value}` : "Not chosen"}</strong>
      </p>
    </div>
  );
}
