import { blackScholesCall } from "@/lib/pricing";
import { normal, seededRandom } from "@/lib/train/rng";

/**
 * The homepage's Monte Carlo picture: simulate a year of a stock's price under
 * geometric Brownian motion, many times, and price a call as the discounted
 * average payoff. Seeded, so the server and the browser draw the same paths.
 */
export interface McParams {
  spot: number;
  strike: number;
  vol: number;
  rate: number;
  years: number;
  steps: number;
  paths: number;
  sims: number;
}

export const HERO_MC: McParams = { spot: 100, strike: 100, vol: 0.2, rate: 0.04, years: 1, steps: 52, paths: 44, sims: 4000 };

export interface McResult {
  /** Price paths to draw, each `steps + 1` points long. */
  paths: number[][];
  /** Terminal prices of every simulation (the drawn paths included). */
  terminals: number[];
  mcPrice: number;
  bsPrice: number;
  /** Share of simulations that finish above the strike. */
  itmShare: number;
}

export function simulate(p: McParams, seed: number): McResult {
  const rand = seededRandom(seed);
  const dt = p.years / p.steps;
  const drift = (p.rate - 0.5 * p.vol * p.vol) * dt;
  const shock = p.vol * Math.sqrt(dt);

  const paths: number[][] = [];
  const terminals: number[] = [];
  for (let i = 0; i < p.paths; i++) {
    const path = [p.spot];
    let s = p.spot;
    for (let t = 0; t < p.steps; t++) {
      s *= Math.exp(drift + shock * normal(rand));
      path.push(s);
    }
    paths.push(path);
    terminals.push(s);
  }
  // The rest jump straight to expiry: one draw over the whole year.
  const yearDrift = (p.rate - 0.5 * p.vol * p.vol) * p.years;
  const yearShock = p.vol * Math.sqrt(p.years);
  for (let i = p.paths; i < p.sims; i++) {
    terminals.push(p.spot * Math.exp(yearDrift + yearShock * normal(rand)));
  }

  const payoff = terminals.reduce((sum, s) => sum + Math.max(s - p.strike, 0), 0) / terminals.length;
  return {
    paths,
    terminals,
    mcPrice: Math.exp(-p.rate * p.years) * payoff,
    bsPrice: blackScholesCall(p.spot, p.strike, p.years, p.rate, p.vol),
    itmShare: terminals.filter((s) => s > p.strike).length / terminals.length,
  };
}

/** Counts of `values` in equal bins from `lo` to `hi`; values outside go to the end bins. */
export function histogram(values: readonly number[], lo: number, hi: number, bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  const width = (hi - lo) / bins;
  for (const v of values) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / width)));
    counts[i] += 1;
  }
  return counts;
}
