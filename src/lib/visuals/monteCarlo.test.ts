import { describe, expect, it } from "vitest";
import { HERO_MC, histogram, simulate } from "./monteCarlo";

describe("homepage Monte Carlo", () => {
  it("is deterministic for a seed, so server and browser draw the same picture", () => {
    const a = simulate(HERO_MC, 2026);
    const b = simulate(HERO_MC, 2026);
    expect(a.paths[3][10]).toBe(b.paths[3][10]);
    expect(a.mcPrice).toBe(b.mcPrice);
  });

  it("draws the right number of paths and simulations", () => {
    const r = simulate(HERO_MC, 1);
    expect(r.paths).toHaveLength(HERO_MC.paths);
    expect(r.paths[0]).toHaveLength(HERO_MC.steps + 1);
    expect(r.terminals).toHaveLength(HERO_MC.sims);
  });

  it("lands near Black-Scholes, as the copy promises", () => {
    // Standard error with 4,000 sims is about 0.23; allow a generous band.
    for (const seed of [1, 2, 3, 2026]) {
      const r = simulate(HERO_MC, seed);
      expect(Math.abs(r.mcPrice - r.bsPrice)).toBeLessThan(1);
    }
    expect(simulate(HERO_MC, 1).bsPrice).toBeCloseTo(9.925, 2);
  });

  it("bins values and clamps the tails", () => {
    expect(histogram([0, 5, 9.99, 10, 50, -3], 0, 20, 2)).toEqual([4, 2]);
  });
});
