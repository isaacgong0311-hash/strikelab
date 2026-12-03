"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { HERO_MC, histogram, simulate } from "@/lib/visuals/monteCarlo";
import styles from "./MonteCarloHero.module.css";

const W = 640;
const H = 360;
const X0 = 46;
const X1 = 496;
const Y0 = 20;
const Y1 = 318;
const LO = 50;
const HI = 180;
const BINS = 26;
const HX0 = 512;
const HX1 = 630;
const FIRST_SEED = 2026;

const y = (price: number) => Y1 - ((Math.min(HI, Math.max(LO, price)) - LO) / (HI - LO)) * (Y1 - Y0);
const money = (n: number) => `$${n.toFixed(2)}`;

/**
 * The homepage picture: 44 simulated price paths drawing themselves across a
 * year, a histogram of 4,000 simulated endings filling in at the right, and
 * the call priced two ways. "Run it again" re-seeds, so a visitor sees the
 * Monte Carlo estimate wobble around the Black-Scholes value.
 */
export default function MonteCarloHero() {
  const [seed, setSeed] = useState(FIRST_SEED);
  const p = HERO_MC;
  const result = useMemo(() => simulate(p, seed), [p, seed]);
  const counts = useMemo(() => histogram(result.terminals, LO, HI, BINS), [result]);
  const maxCount = Math.max(...counts);
  const binH = (Y1 - Y0) / BINS;
  const strikeY = y(p.strike);

  const d = (path: number[]) =>
    path.map((s, i) => `${i === 0 ? "M" : "L"}${(X0 + (i / p.steps) * (X1 - X0)).toFixed(1)} ${y(s).toFixed(1)}`).join("");

  return (
    <figure className={styles.card} aria-labelledby="mc-caption">
      <div className={styles.top}>
        <span className={styles.app}>Monte Carlo</span>
        <span className={styles.params}>1-year call · strike $100 · σ 20% · r 4%</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="img" aria-label={`${p.paths} simulated one-year price paths for a $100 stock, and a histogram of ${p.sims.toLocaleString("en-US")} simulated prices a year from now. ${Math.round(result.itmShare * 100)}% finish above the $100 strike.`}>
        {[60, 100, 140, 180].map((t) => (
          <g key={t}>
            <line x1={X0} x2={HX1} y1={y(t)} y2={y(t)} className={styles.grid} />
            <text x={X0 - 8} y={y(t) + 3.5} textAnchor="end" className={styles.tick}>{t}</text>
          </g>
        ))}
        <text x={X0} y={H - 18} className={styles.tick}>Today</text>
        <text x={X1} y={H - 18} textAnchor="end" className={styles.tick}>1 year</text>
        <text x={(HX0 + HX1) / 2} y={H - 18} textAnchor="middle" className={styles.tick}>Where it ends</text>

        <g key={seed}>
          {result.paths.map((path, i) => (
            <path
              key={i}
              d={d(path)}
              pathLength={1}
              className={`${styles.path} ${path[path.length - 1] > p.strike ? styles.itm : styles.otm}`}
              style={{ "--i": i } as CSSProperties}
            />
          ))}
          {counts.map((c, i) => {
            const top = Y1 - (i + 1) * binH;
            const mid = LO + ((i + 0.5) * (HI - LO)) / BINS;
            return (
              <rect
                key={i}
                x={HX0}
                y={top + 0.75}
                width={Math.max(0.5, (c / maxCount) * (HX1 - HX0))}
                height={binH - 1.5}
                rx={1}
                className={`${styles.bar} ${mid > p.strike ? styles.barItm : ""}`}
                style={{ "--i": BINS - i } as CSSProperties}
              />
            );
          })}
        </g>

        <line x1={X0} x2={HX1} y1={strikeY} y2={strikeY} className={styles.strike} />
        <text x={X0 + 10} y={strikeY - 10} className={styles.strikeLabel}>strike $100</text>
        <circle cx={X0} cy={y(p.spot)} r={3.5} className={styles.spot} />
      </svg>

      <div className={styles.readout} key={`r-${seed}`}>
        <div>
          <span className={styles.label}>Simulated value</span>
          <strong className={styles.value}>{money(result.mcPrice)}</strong>
          <span className={styles.sub}>{p.sims.toLocaleString("en-US")} simulated years</span>
        </div>
        <div>
          <span className={styles.label}>Black–Scholes</span>
          <strong className={`${styles.value} ${styles.bs}`}>{money(result.bsPrice)}</strong>
          <span className={styles.sub}>the formula, exactly</span>
        </div>
        <div>
          <span className={styles.label}>Finish above strike</span>
          <strong className={styles.value}>{Math.round(result.itmShare * 100)}%</strong>
          <span className={styles.sub}>green paths</span>
        </div>
      </div>

      <figcaption id="mc-caption" className={styles.bottom}>
        <span>Simulate the future thousands of times and average the payoff: that&apos;s an option price. You&apos;ll code this.</span>
        <span className={styles.actions}>
          <button type="button" className={styles.rerun} onClick={() => setSeed((s) => s + 1)}>Run it again</button>
          <Link href="/blog/monte-carlo-option-pricing?src=home-mc" className={styles.link}>How it works<span aria-hidden="true"> →</span></Link>
        </span>
      </figcaption>
    </figure>
  );
}
