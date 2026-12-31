import type { Rules } from "./math";

export interface Prompt extends Rules {
  /** Two answers with different ideas, so every round is known to be playable. Never shown in the game. */
  proof: [string, string];
}

/** Any operation goes. */
const OPEN: Prompt[] = [
  { target: 24, proof: ["12*2", "5^2-1"] },
  { target: 36, proof: ["30+6", "6^2"] },
  { target: 10, proof: ["5+5", "√100"] },
  { target: 100, proof: ["99+1", "10^2"] },
  { target: 60, proof: ["6*10", "5!/2"] },
  { target: 48, proof: ["50-2", "4!*2"] },
  { target: 64, proof: ["8^2", "60+4"] },
  { target: 120, proof: ["5!", "100+20"] },
  { target: 7, proof: ["10-3", "√49"] },
  { target: 50, proof: ["25*2", "100/2"] },
  { target: 81, proof: ["80+1", "9^2"] },
  { target: 15, proof: ["5*3", "16-1"] },
];

/** The obvious way is blocked. */
const BANNED: Prompt[] = [
  { target: 24, ban: ["*"], proof: ["20+4", "48/2"] },
  { target: 100, ban: ["*", "+"], proof: ["10^2", "101-1"] },
  { target: 30, ban: ["+", "*"], proof: ["60/2", "6^2-6"] },
  { target: 12, ban: ["+", "-"], proof: ["6*2", "24/2"] },
  { target: 18, ban: ["*", "-"], proof: ["9+9", "36/2"] },
  { target: 40, ban: ["+", "*"], proof: ["50-10", "80/2"] },
  { target: 6, ban: ["+", "-"], proof: ["3!", "2*3"] },
  { target: 25, ban: ["+", "*"], proof: ["5^2", "30-5"] },
  { target: 72, ban: ["*"], proof: ["70+2", "144/2"] },
  { target: 9, ban: ["+", "-"], proof: ["3^2", "√81"] },
];

/** One digit, used as often as you like. */
const ONE_DIGIT: Prompt[] = [
  { target: 20, digit: 4, proof: ["4*4+4", "4!-4"] },
  { target: 8, digit: 4, proof: ["4+4", "4*√4"] },
  { target: 12, digit: 3, proof: ["3*3+3", "3!+3!"] },
  { target: 36, digit: 3, proof: ["33+3", "3!*3!"] },
  { target: 30, digit: 5, proof: ["5*5+5", "5!/(5-5/5)"] },
  { target: 11, digit: 5, proof: ["55/5", "5+5+5/5"] },
  { target: 8, digit: 2, proof: ["2+2+2+2", "2*2*2"] },
  { target: 24, digit: 2, proof: ["22+2", "(2+2)!"] },
  { target: 10, digit: 9, proof: ["9+9/9", "9+√9/√9"] },
  { target: 16, digit: 4, proof: ["4*4", "4!-4-4"] },
];

export const PROMPTS: Prompt[] = [...OPEN, ...BANNED, ...ONE_DIGIT];
/** What each round draws from: it opens easy and gets stranger. */
const SHAPE = [OPEN, BANNED, OPEN, ONE_DIGIT, BANNED];
export const ROUNDS = SHAPE.length;

/** Five prompts, as positions in PROMPTS. Skips ones this room has seen until it runs out. */
export function pickPrompts(random: () => number, seen: number[] = []): number[] {
  const chosen: number[] = [];
  for (const pool of SHAPE) {
    const all = pool.map((p) => PROMPTS.indexOf(p));
    // The same target twice in one game would let someone reuse an answer.
    const open = all.filter((i) => !chosen.some((c) => PROMPTS[c].target === PROMPTS[i].target));
    const fresh = open.filter((i) => !seen.includes(i));
    const from = fresh.length ? fresh : open;
    chosen.push(from[Math.floor(random() * from.length)]);
  }
  return chosen;
}

const NAMES: Record<string, string> = { "+": "+", "-": "−", "*": "×", "/": "÷" };
/** The twist in words, or null for an open round. */
export function twist(p: Rules): string | null {
  if (p.digit !== undefined) return `Only the digit ${p.digit}`;
  if (p.ban?.length) return `No ${p.ban.map((b) => NAMES[b]).join(" or ")}`;
  return null;
}
