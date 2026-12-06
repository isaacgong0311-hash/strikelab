/**
 * Named compute functions for the lessons' formula sandboxes, keyed by
 * `computeId` in the lesson data. Plain functions in a plain module so the
 * client widget (FormulaSandbox) and server code or tests (the investing
 * unit's answer keys) run the exact same math. Lesson data can't carry the
 * functions themselves: it flows from a Server Component to a Client
 * Component as a prop, and only serializable data crosses that boundary.
 */

/** Abramowitz & Stegun 7.1.26 — accurate to ~1.5e-7, plenty for a "try it" widget. */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const t = 1 / (1 + p * ax);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
  return sign * y;
}
function normCdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}
function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/** Shared d1/d2 for the Black-Scholes-family sandboxes below (call side only — these are "try it" widgets, not full pricers). */
function bsD1D2(v: Record<string, number>) {
  const S = v.stock, K = v.strike, T = v.time, r = v.rate / 100, sigma = v.vol / 100;
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  return { S, K, T, r, sigma, d1, d2 };
}

export const SANDBOX_COMPUTE: Record<string, (v: Record<string, number>) => number> = {
  marketCap: (v) => v.price * v.shares * 1e9,
  bidAskSpread: (v) => v.ask - v.bid,
  grossMargin: (v) => (v.revenue === 0 ? 0 : ((v.revenue - v.cogs) / v.revenue) * 100),
  peRatio: (v) => v.price / v.eps,
  sharpeRatio: (v) => (v.vol === 0 ? 0 : (v.ret - v.rf) / v.vol),
  compoundGrowth: (v) => v.initial * Math.pow(1 + v.rate / 100, v.years),
  intrinsicValueCall: (v) => Math.max(v.price - v.strike, 0),
  putCallParity: (v) => v.stock - v.strike * Math.exp((-v.rate / 100) * v.time),
  capm: (v) => v.rf + v.beta * (v.rm - v.rf),
  maxDrawdown: (v) => (v.peak === 0 ? 0 : ((v.peak - v.trough) / v.peak) * 100),
  // Annual-pay bond price: sum of discounted coupons + discounted face value.
  bondPrice: (v) => {
    const face = v.face, couponRate = v.coupon / 100, y = v.yield / 100, n = v.years;
    const coupon = face * couponRate;
    if (y === 0) return coupon * n + face;
    const pvCoupons = coupon * (1 - Math.pow(1 + y, -n)) / y;
    const pvFace = face / Math.pow(1 + y, n);
    return pvCoupons + pvFace;
  },
  zscore: (v) => (v.std === 0 ? 0 : (v.spread - v.mean) / v.std),
  rhoCall: (v) => {
    const { K, T, r, d2 } = bsD1D2(v);
    return (K * T * Math.exp(-r * T) * normCdf(d2)) / 100;
  },
  blackScholesCall: (v) => {
    const { S, K, T, r, d1, d2 } = bsD1D2(v);
    return S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
  },
  deltaCall: (v) => {
    const { d1 } = bsD1D2(v);
    return normCdf(d1);
  },
  thetaCall: (v) => {
    const { S, K, T, r, sigma, d1, d2 } = bsD1D2(v);
    const common = (-S * normPdf(d1) * sigma) / (2 * Math.sqrt(T));
    return (common - r * K * Math.exp(-r * T) * normCdf(d2)) / 365;
  },
  gammaCall: (v) => {
    const { S, T, sigma, d1 } = bsD1D2(v);
    return normPdf(d1) / (S * sigma * Math.sqrt(T));
  },
  vegaCall: (v) => {
    const { S, T, d1 } = bsD1D2(v);
    return (S * normPdf(d1) * Math.sqrt(T)) / 100;
  },
};

/** Runs one sandbox's formula, or NaN for an unknown id or a formula that throws. */
export function computeSandbox(computeId: string, values: Record<string, number>): number {
  const compute = SANDBOX_COMPUTE[computeId];
  if (!compute) return NaN;
  try {
    return compute(values);
  } catch {
    return NaN;
  }
}
