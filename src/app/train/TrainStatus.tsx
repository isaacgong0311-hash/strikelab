"use client";

import { useTrain } from "@/components/train/useTrain";
import styles from "@/components/train/train.module.css";
import { signed } from "@/lib/train/market";
import { PUZZLES } from "@/lib/train/puzzles";
import type { DrillId } from "@/lib/train/storage";

/** The visitor's own training record, from this device. */
export function TrainStatus() {
  const { state, hydrated, streak } = useTrain();
  const solved = Object.keys(state.solved).length;
  const fmtBest = (id: DrillId) => {
    const v = state.best[id];
    if (v === undefined) return "–";
    return id === "market" ? signed(v) : String(v);
  };
  return (
    <aside className={`${styles.panel} ${styles.statusCard}`} aria-labelledby="train-status">
      <p id="train-status" className={styles.statusLabel}>Your training, on this device</p>
      <dl>
        <div className={styles.statusRow}><dt>Streak</dt><dd>{hydrated ? `${streak} ${streak === 1 ? "day" : "days"}` : "–"}</dd></div>
        <div className={styles.statusRow}><dt>Sprint best, Standard</dt><dd>{hydrated ? fmtBest("sprint-standard") : "–"}</dd></div>
        <div className={styles.statusRow}><dt>Sprint best, Trader</dt><dd>{hydrated ? fmtBest("sprint-trader") : "–"}</dd></div>
        <div className={styles.statusRow}><dt>Market best edge</dt><dd>{hydrated ? fmtBest("market") : "–"}</dd></div>
        <div className={styles.statusRow}><dt>Puzzles solved</dt><dd>{hydrated ? `${solved} of ${PUZZLES.length}` : "–"}</dd></div>
      </dl>
    </aside>
  );
}

/** "Best: 34" under a drill card, once known. */
export function DrillBest({ drill, label = "Your best" }: { drill: DrillId | "puzzles"; label?: string }) {
  const { state, hydrated } = useTrain();
  if (!hydrated) return <span className={styles.drillBest}>&nbsp;</span>;
  if (drill === "puzzles") {
    const n = Object.keys(state.solved).length;
    return <span className={styles.drillBest}>{n > 0 ? <>Solved <strong>{n}</strong></> : "Not started"}</span>;
  }
  const v = state.best[drill];
  if (v === undefined) return <span className={styles.drillBest}>Not played yet</span>;
  return <span className={styles.drillBest}>{label}: <strong>{drill === "market" ? signed(v) : v}</strong></span>;
}
