import { pick, randInt, type Rand } from "./rng";

/**
 * The mental-math sprint. Trading firms screen for fast, accurate arithmetic,
 * so the drill is simple on purpose: as many right answers as you can in two
 * minutes, and a right answer moves you on without pressing Enter.
 */
export type SprintMode = "standard" | "trader";
export type SprintOp = "add" | "sub" | "mul" | "div" | "pct" | "dec";

export interface SprintQuestion {
  prompt: string;
  answer: number;
  op: SprintOp;
}

export const SPRINT_SECONDS = 120;

export const SPRINT_MODES: Record<SprintMode, { label: string; description: string }> = {
  standard: {
    label: "Standard",
    description: "Add, subtract, multiply and divide. Two-digit numbers, times tables to 12.",
  },
  trader: {
    label: "Trader",
    description: "Bigger numbers, percentages and decimals: the arithmetic of prices and P&L.",
  },
};

export const OP_LABELS: Record<SprintOp, string> = {
  add: "Addition",
  sub: "Subtraction",
  mul: "Multiplication",
  div: "Division",
  pct: "Percentages",
  dec: "Decimals",
};

const PERCENTS = [5, 10, 15, 20, 25, 30, 40, 50, 75] as const;
const DECIMALS = [0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 1.25, 1.5, 2.5] as const;

/** Rounds away floating-point dust (0.1 + 0.2) so answers compare cleanly. */
export function clean(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

export function makeQuestion(mode: SprintMode, rand: Rand): SprintQuestion {
  const ops: SprintOp[] = mode === "standard" ? ["add", "sub", "mul", "div"] : ["add", "sub", "mul", "div", "pct", "dec"];
  const op = pick(rand, ops);
  const big = mode === "trader";

  switch (op) {
    case "add": {
      const a = big ? randInt(rand, 10, 999) : randInt(rand, 2, 100);
      const b = big ? randInt(rand, 10, 999) : randInt(rand, 2, 100);
      return { op, prompt: `${a} + ${b}`, answer: a + b };
    }
    case "sub": {
      // The reverse of an addition, so the answer is never negative.
      const a = big ? randInt(rand, 10, 999) : randInt(rand, 2, 100);
      const b = big ? randInt(rand, 10, 999) : randInt(rand, 2, 100);
      return { op, prompt: `${a + b} − ${b}`, answer: a };
    }
    case "mul": {
      const a = big ? randInt(rand, 2, 19) : randInt(rand, 2, 12);
      const b = big ? randInt(rand, 11, 99) : randInt(rand, 2, 100);
      return { op, prompt: `${a} × ${b}`, answer: a * b };
    }
    case "div": {
      // The reverse of a multiplication, so it always divides exactly.
      const a = big ? randInt(rand, 2, 19) : randInt(rand, 2, 12);
      const b = big ? randInt(rand, 11, 99) : randInt(rand, 2, 100);
      return { op, prompt: `${a * b} ÷ ${a}`, answer: b };
    }
    case "pct": {
      const p = pick(rand, PERCENTS);
      const n = 20 * randInt(rand, 2, 60);
      return { op, prompt: `${p}% of ${n}`, answer: clean((p * n) / 100) };
    }
    case "dec": {
      const d = pick(rand, DECIMALS);
      const n = 4 * randInt(rand, 1, 24);
      return { op, prompt: `${d} × ${n}`, answer: clean(d * n) };
    }
  }
}

/** Reads what the student typed: spaces and thousands commas are fine. */
export function parseTyped(input: string): number | null {
  const trimmed = input.replace(/[\s,]/g, "").replace(/^−/, "-");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function isRight(question: SprintQuestion, input: string): boolean {
  const n = parseTyped(input);
  return n !== null && Math.abs(n - question.answer) < 1e-6;
}

export interface SprintSummary {
  correct: number;
  skipped: number;
  /** Average seconds per right answer, or null with none. */
  pace: number | null;
  byOp: { op: SprintOp; correct: number; seconds: number }[];
}

export interface SprintAnswer {
  op: SprintOp;
  correct: boolean;
  ms: number;
}

export function summarize(answers: SprintAnswer[], totalSeconds = SPRINT_SECONDS): SprintSummary {
  const correct = answers.filter((a) => a.correct).length;
  const skipped = answers.length - correct;
  const ops = new Map<SprintOp, { correct: number; ms: number }>();
  for (const a of answers) {
    if (!a.correct) continue;
    const entry = ops.get(a.op) ?? { correct: 0, ms: 0 };
    entry.correct += 1;
    entry.ms += a.ms;
    ops.set(a.op, entry);
  }
  return {
    correct,
    skipped,
    pace: correct > 0 ? Math.round((totalSeconds / correct) * 10) / 10 : null,
    byOp: [...ops.entries()]
      .map(([op, v]) => ({ op, correct: v.correct, seconds: Math.round(v.ms / v.correct / 100) / 10 }))
      .sort((x, y) => y.seconds - x.seconds),
  };
}
