import { randInt, type Rand } from "./rng";

/**
 * Make a market: the dice game trading firms use to teach market making.
 *
 * Three dice are rolled and hidden. The contract settles at their sum. You
 * quote a bid (where you buy) and an ask (where you sell), and one trader
 * answers each quote. Usually it is a customer who trades for their own
 * reasons; one time in four it is an informed trader who has seen one more die
 * than you and only trades when your market is wrong. After each quote one die
 * is turned over, so you quote three times per round with more information
 * each time.
 *
 * What it teaches: centre your market on your expected value, and know that
 * the trades you get are not random. Tight markets attract customers (who pay
 * you the spread) but informed traders pick off a market that is off-centre.
 */

export const MARKET_ROUNDS = 5;
export const DICE = 3;
export const TICK = 0.5;
export const MIN_WIDTH = 0.5;
export const MAX_WIDTH = 3;
/**
 * How often the trader is the informed one. At one in four, a market centred
 * on your expected value and about 2 wide earns a small edge (customers pay
 * the spread more than informed traders take back), while a tight or
 * off-centre market loses. Tested in train.test.ts.
 */
export const INFORMED_SHARE = 0.25;
/** What one unseen die is worth on average. */
export const DIE_MEAN = 3.5;

export interface Quote {
  bid: number;
  ask: number;
}

export type Counterparty = "customer" | "informed";
/** The counterparty's side: "buy" means they bought from you at your ask. */
export type Side = "buy" | "sell";

export interface Fill {
  stage: number;
  quote: Quote;
  counterparty: Counterparty;
  /** The informed trader's expected value of the sum; null for a customer. */
  theirFair: number | null;
  side: Side | null;
  price: number | null;
}

export function rollDice(rand: Rand): number[] {
  return Array.from({ length: DICE }, () => randInt(rand, 1, 6));
}

/** Expected sum given the dice you have seen. */
export function fairValue(known: readonly number[], total = DICE): number {
  return known.reduce((s, d) => s + d, 0) + (total - known.length) * DIE_MEAN;
}

function onTick(n: number): boolean {
  return Math.abs(n / TICK - Math.round(n / TICK)) < 1e-9;
}

/** Why a quote can't be sent, or null when it can. */
export function quoteError(q: Quote): string | null {
  if (!Number.isFinite(q.bid) || !Number.isFinite(q.ask)) return "Enter both a bid and an ask.";
  if (!onTick(q.bid) || !onTick(q.ask)) return "Prices move in steps of 0.5.";
  if (q.bid >= q.ask) return "Your bid has to be below your ask.";
  if (q.ask - q.bid > MAX_WIDTH + 1e-9) return `The desk caps your market at ${MAX_WIDTH} wide.`;
  if (q.bid < 0 || q.ask > DICE * 6 + MAX_WIDTH) return `Quote somewhere near the possible sums, ${DICE} to ${DICE * 6}.`;
  return null;
}

/** Customers trade more on a tighter market: always at 0.5 wide, rarely at 3. */
export function customerChance(width: number): number {
  return Math.min(1, Math.max(0, (MAX_WIDTH + MIN_WIDTH - width) / MAX_WIDTH));
}

/**
 * One trader answers your quote at `stage` (0, 1 or 2 dice shown to you).
 * The informed trader has seen `stage + 1` dice.
 */
export function playStage(stage: number, quote: Quote, dice: readonly number[], rand: Rand): Fill {
  const informed = rand() < INFORMED_SHARE;
  if (informed) {
    const theirFair = fairValue(dice.slice(0, stage + 1));
    const side: Side | null = theirFair > quote.ask ? "buy" : theirFair < quote.bid ? "sell" : null;
    return { stage, quote, counterparty: "informed", theirFair, side, price: side === "buy" ? quote.ask : side === "sell" ? quote.bid : null };
  }
  const trades = rand() < customerChance(quote.ask - quote.bid);
  const side: Side | null = trades ? (rand() < 0.5 ? "buy" : "sell") : null;
  return { stage, quote, counterparty: "customer", theirFair: null, side, price: side === "buy" ? quote.ask : side === "sell" ? quote.bid : null };
}

/** Your P&L on one fill once the dice settle at `settlement`. */
export function fillPnl(fill: Fill, settlement: number): number {
  if (fill.side === "buy") return fill.quote.ask - settlement; // you sold
  if (fill.side === "sell") return settlement - fill.quote.bid; // you bought
  return 0;
}

export function roundPnl(fills: readonly Fill[], dice: readonly number[]): number {
  const settlement = dice.reduce((s, d) => s + d, 0);
  return fills.reduce((s, f) => s + fillPnl(f, settlement), 0);
}

/**
 * What a fill was worth on average, before dice luck: the price against the
 * best information anyone in the trade had. Against a customer that is your
 * own expected value; against an informed trader it is theirs.
 */
export function fillEdge(fill: Fill, dice: readonly number[]): number {
  if (!fill.side) return 0;
  const value = fill.theirFair ?? fairValue(dice.slice(0, fill.stage));
  return fill.side === "buy" ? fill.quote.ask - value : value - fill.quote.bid;
}

export function roundEdge(fills: readonly Fill[], dice: readonly number[]): number {
  return fills.reduce((s, f) => s + fillEdge(f, dice), 0);
}

/** Your net position after these fills: +1 for each one you bought. */
export function position(fills: readonly Fill[]): number {
  return fills.reduce((p, f) => p + (f.side === "sell" ? 1 : f.side === "buy" ? -1 : 0), 0);
}

/** A market centred on your expected value, `width` wide, on the 0.5 grid. */
export function centredQuote(fair: number, width = 1): Quote {
  const bid = Math.round((fair - width / 2) / TICK) * TICK;
  return { bid, ask: bid + width };
}

/** "+1.5", "−2", "0" for a P&L. */
export function signed(n: number): string {
  if (Math.abs(n) < 1e-9) return "0";
  const text = Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(n).toFixed(1);
  return `${n > 0 ? "+" : "−"}${text}`;
}
