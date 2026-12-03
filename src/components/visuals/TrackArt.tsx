import styles from "./TrackArt.module.css";

/**
 * A small line drawing of the idea each track builds to: compounding for
 * Investing Fundamentals, the call payoff for Options Pricing, the efficient
 * frontier for Quant Investing. Pure SVG; the lines draw in once on load.
 */
export default function TrackArt({ trackId }: { trackId: string }) {
  return (
    <svg className={styles.art} viewBox="0 0 132 60" aria-hidden="true" focusable="false">
      <line x1="6" y1="54" x2="126" y2="54" className={styles.axis} />
      <line x1="6" y1="6" x2="6" y2="54" className={styles.axis} />
      {trackId === "investing" && (
        <>
          {/* $1 growing at 8% a year for 30 years, against simple interest. */}
          <path pathLength={1} className={`${styles.line} ${styles.muted}`} d="M6 50 L126 40.4" />
          <path
            pathLength={1}
            className={styles.line}
            d={Array.from({ length: 31 }, (_, i) => `${i === 0 ? "M" : "L"}${(6 + i * 4).toFixed(1)} ${(54 - 4 * 1.08 ** i).toFixed(1)}`).join(" ")}
          />
          <circle cx="126" cy={(54 - 4 * 1.08 ** 30).toFixed(1)} r="2.5" className={styles.dot} />
        </>
      )}
      {trackId === "options" && (
        <>
          {/* Long call: flat at minus the premium, then up and to the right past the strike. */}
          <line x1="6" y1="40" x2="126" y2="40" className={styles.zero} />
          <path pathLength={1} className={styles.line} d="M6 46 L70 46 L126 10" />
          <line x1="70" y1="12" x2="70" y2="54" className={styles.zero} />
          <circle cx="70" cy="46" r="2.5" className={styles.dot} />
        </>
      )}
      {trackId === "quant" && (
        <>
          {/* Random portfolios under the efficient frontier. */}
          {[
            [34, 40], [44, 34], [52, 42], [60, 30], [66, 38], [74, 26], [80, 34], [88, 30], [96, 40], [104, 32], [58, 46], [84, 44],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.6" className={styles.scatter} style={{ animationDelay: `${300 + i * 40}ms` }} />
          ))}
          <path pathLength={1} className={styles.line} d="M30 48 C 30 30, 52 16, 120 10" />
          <circle cx="44" cy="24" r="2.5" className={styles.dot} />
        </>
      )}
    </svg>
  );
}
