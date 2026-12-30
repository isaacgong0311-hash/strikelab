import { SITE_URL } from "@/lib/site";
import { QUESTIONS_PER_DAY, dateForDay, type Question } from "./questions";

/** You name a number, then bet on how close it is. A tighter bet pays more; a miss pays nothing. */
export const BETS = [
  { id: "tight", label: "Within 5%", pct: 0.05, points: 100, square: "🟩" },
  { id: "close", label: "Within 20%", pct: 0.2, points: 60, square: "🟨" },
  { id: "loose", label: "Within 50%", pct: 0.5, points: 30, square: "🟧" },
] as const;
export type BetId = (typeof BETS)[number]["id"];
export const MAX_SCORE = QUESTIONS_PER_DAY * BETS[0].points;

export interface Play { guess: number; bet: BetId }

export const betById = (id: BetId) => BETS.find((b) => b.id === id)!;
/** How far off, as a share of the answer: 0.1 is 10%. */
export const missBy = (q: Question, guess: number) => Math.abs(guess - q.answer) / q.answer;
export function pointsFor(q: Question, play: Play): number {
  const bet = betById(play.bet);
  // A hair of slack so a guess exactly on the line isn't lost to floating point.
  return missBy(q, play.guess) <= bet.pct + 1e-9 ? bet.points : 0;
}
export const scoreOf = (qs: Question[], plays: Play[]) => plays.reduce((sum, p, i) => sum + pointsFor(qs[i], p), 0);

/** Reads what people type: 604,800, $1.5k, 2m, 35%. Null when it isn't a positive number. */
export function parseGuess(raw: string): number | null {
  const m = /^\$?(\d+\.?\d*|\.\d+)(k|m|b)?%?$/i.exec(raw.trim().replace(/[\s,]/g, ""));
  if (!m) return null;
  const scale = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase()] ?? 1;
  const n = Number(m[1]) * scale;
  return Number.isFinite(n) && n > 0 && n <= 1e15 ? n : null;
}

export function formatAnswer(n: number, unit: string): string {
  const s = n.toLocaleString("en-US", { maximumFractionDigits: n < 1000 ? 2 : 0 });
  return unit === "$" ? `$${s}` : unit === "%" ? `${s}%` : s;
}

// ── Saved on this device only ────────────────────────────────────
export const BALLPARK_KEY = "strikelab_ballpark_v1";
export interface Saved {
  plays: Record<string, Play[]>;
  /** Day numbers finished on the day itself. Catching up later doesn't extend a streak. */
  onTime: number[];
}
export const EMPTY_SAVED: Saved = { plays: {}, onTime: [] };

export function parseSaved(raw: string | null): Saved {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<Saved> | null;
    if (!v || typeof v !== "object") return EMPTY_SAVED;
    const plays: Saved["plays"] = {};
    for (const [day, list] of Object.entries(v.plays ?? {})) {
      if (!/^\d{1,5}$/.test(day) || !Array.isArray(list) || list.length > QUESTIONS_PER_DAY) continue;
      if (list.every((p) => p && Number.isFinite(p.guess) && p.guess > 0 && BETS.some((b) => b.id === p.bet))) plays[day] = list;
    }
    const onTime = Array.isArray(v.onTime) ? v.onTime.filter((d) => Number.isInteger(d) && d > 0) : [];
    return { plays, onTime };
  } catch {
    return EMPTY_SAVED;
  }
}

export function addPlay(saved: Saved, day: number, today: number, play: Play): Saved {
  const before = saved.plays[day] ?? [];
  if (before.length >= QUESTIONS_PER_DAY) return saved;
  const list = [...before, play];
  const finishedToday = list.length === QUESTIONS_PER_DAY && day === today && !saved.onTime.includes(day);
  return { plays: { ...saved.plays, [day]: list }, onTime: finishedToday ? [...saved.onTime, day] : saved.onTime };
}

/** Days in a row ending today, or yesterday while today is still unplayed. */
export function streakOf(onTime: number[], today: number): number {
  const set = new Set(onTime);
  let d = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(d)) { n++; d--; }
  return n;
}

// ── Sharing ──────────────────────────────────────────────────────
export function parseDay(raw: string | undefined): number | null {
  return raw && /^\d{1,5}$/.test(raw) && Number(raw) >= 1 ? Number(raw) : null;
}
export function parseBeat(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n <= MAX_SCORE && n % 10 === 0 ? n : null;
}
/** The score and the shape of the round, never the answers. */
export function shareText(day: number, qs: Question[], plays: Play[], streak: number): string {
  const squares = plays.map((p, i) => (pointsFor(qs[i], p) ? betById(p.bet).square : "⬛")).join("");
  return `Ballpark #${day}: ${scoreOf(qs, plays)}/${MAX_SCORE}\n${squares}${streak > 1 ? `  ${streak}-day streak` : ""}\nBeat me:`;
}
export const challengeUrl = (day: number, score: number) => `${SITE_URL}/play?d=${day}&beat=${score}`;

export function dayLabel(day: number): string {
  const [y, m, d] = dateForDay(day).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}
