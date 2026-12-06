/**
 * The end of a season: each student's recap, and the "tell me when the next
 * season opens" sign-up (migration 0028). Pure functions; /seasons and the
 * dashboard render what these return.
 */
import type { WeekView } from "./status";

/** "Season 2" after "Season 1"; otherwise "the next season". */
export function nextSeasonName(title: string): string {
  const match = /^Season (\d+)$/i.exec(title.trim());
  return match ? `Season ${Number(match[1]) + 1}` : "the next season";
}

/** True once the last week's challenge has opened, when the sign-up starts to show during a live season. */
export function finalWeekOpen(now: Date, challenges: readonly { week: number; opens_at: string }[]): boolean {
  if (challenges.length === 0) return false;
  const last = challenges.reduce((a, b) => (b.week > a.week ? b : a));
  const opens = Date.parse(last.opens_at);
  return Number.isFinite(opens) && now.getTime() >= opens;
}

/**
 * The season whose sign-up list to offer while `display` (the season /seasons
 * shows) is scheduled but hasn't started: the one that ended most recently.
 * Seeding Season 2 ahead of time mustn't take the card away, because it is
 * the only place a student on the list can leave it. Null once `display` has
 * started, or when nothing has ended yet. `today` is a seasonDate.
 */
export function seasonBeforeUpcoming<T extends { starts_on: string; ends_on: string }>(
  seasons: readonly T[],
  display: T | null,
  today: string,
): T | null {
  if (!display || display.starts_on <= today) return null;
  const ended = seasons.filter((s) => s.ends_on < today).sort((a, b) => b.ends_on.localeCompare(a.ends_on));
  return ended[0] ?? null;
}

export type RecapOutcome = "scored" | "checking" | "missed";

export interface RecapWeek {
  week: number;
  title: string;
  outcome: RecapOutcome;
  /** Only when outcome is "scored". */
  score: number | null;
}

export interface SeasonRecap {
  weeks: RecapWeek[];
  scored: number;
  points: number;
  max: number;
  /** Null when the student isn't on the board (no official score, or no handle). */
  rank: number | null;
  /** Players on the board, or null when the board is cut off at its limit and the true count is unknown. */
  ranked: number | null;
  /** Some work is still waiting on an official score, so points and rank can still change. */
  pending: boolean;
  /** Submitted nothing all season. */
  played: boolean;
}

/** The board RPC returns at most this many rows (season_leaderboard, 0024). */
export const BOARD_LIMIT = 100;

function outcome(view: WeekView): RecapOutcome {
  switch (view.kind) {
    case "scored": return "scored";
    case "submitted":
    case "pending_review": return "checking";
    default: return "missed";
  }
}

/**
 * One student's season once it has ended. `views` are statusForWeek results
 * in the same order as `weeks`; `board` is the season board (official scores).
 */
export function seasonRecap(
  weeks: readonly { week: number; title: string }[],
  views: readonly WeekView[],
  board: readonly { rank: number; is_you: boolean }[],
  perChallengeMax: number,
): SeasonRecap {
  const rows: RecapWeek[] = weeks.map((w, i) => {
    const view = views[i] ?? { kind: "closed" };
    const o = outcome(view);
    const score = o === "scored" && view.kind === "scored" && view.score !== null ? Number(view.score) : null;
    return { week: w.week, title: w.title, outcome: o, score };
  });
  const points = rows.reduce((sum, r) => sum + (r.score ?? 0), 0);
  const mine = board.find((row) => row.is_you) ?? null;
  return {
    weeks: rows,
    scored: rows.filter((r) => r.outcome === "scored").length,
    points: Math.round(points * 10) / 10,
    max: perChallengeMax * rows.length,
    rank: mine?.rank ?? null,
    ranked: board.length < BOARD_LIMIT ? board.length : null,
    pending: rows.some((r) => r.outcome === "checking"),
    played: rows.some((r) => r.outcome !== "missed"),
  };
}

/** A season id as the sign-up API accepts it: the same shape as seeded ids like "s1-2026". */
export function parseSeasonId(raw: unknown): string | null {
  return typeof raw === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(raw) ? raw : null;
}
