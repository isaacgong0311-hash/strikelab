import styles from "./train.module.css";

const PIPS: Record<number, [number, number][]> = {
  1: [[24, 24]],
  2: [[15, 15], [33, 33]],
  3: [[14, 14], [24, 24], [34, 34]],
  4: [[15, 15], [33, 15], [15, 33], [33, 33]],
  5: [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]],
  6: [[15, 13], [33, 13], [15, 24], [33, 24], [15, 35], [33, 35]],
};

/** One die. `value` null shows a face-down die; `fresh` plays the turn-over once. */
export default function DiceFace({ value, size = 56, fresh = false, label }: { value: number | null; size?: number; fresh?: boolean; label?: string }) {
  const name = label ?? (value === null ? "Hidden die" : `Die showing ${value}`);
  return (
    <svg
      className={`${styles.die} ${value === null ? styles.dieHidden : ""} ${fresh ? styles.dieFresh : ""}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label={name}
    >
      <rect x="1.5" y="1.5" width="45" height="45" rx="8" className={styles.dieBody} />
      {value === null ? (
        <text x="24" y="31" textAnchor="middle" className={styles.dieQ}>?</text>
      ) : (
        PIPS[value].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="4" className={styles.pip} />)
      )}
    </svg>
  );
}
