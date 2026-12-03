import { addDaysToKey } from "@/lib/progress/streak";

/**
 * Drill scores live on this device only (localStorage), like a game's high
 * score table. Nothing here is sent anywhere, so a logged-out student can play
 * straight away and no migration is needed.
 */

export type DrillId = "sprint-standard" | "sprint-trader" | "market";

export interface TrainState {
  best: Partial<Record<DrillId, number>>;
  /** Puzzle id → the local day it was solved. */
  solved: Record<string, string>;
  /** Local days with at least one finished drill or solved puzzle, oldest first. */
  days: string[];
}

export const TRAIN_KEY = "strikelab_train_v1";
const MAX_DAYS = 400;

export const EMPTY_TRAIN: TrainState = { best: {}, solved: {}, days: [] };

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Reads stored state, dropping anything malformed instead of throwing. */
export function parseTrain(raw: string | null): TrainState {
  if (!raw) return EMPTY_TRAIN;
  try {
    const v: unknown = JSON.parse(raw);
    if (!isRecord(v)) return EMPTY_TRAIN;
    const best: TrainState["best"] = {};
    if (isRecord(v.best)) {
      for (const [k, n] of Object.entries(v.best)) {
        if ((k === "sprint-standard" || k === "sprint-trader" || k === "market") && typeof n === "number" && Number.isFinite(n)) best[k] = n;
      }
    }
    const solved: Record<string, string> = {};
    if (isRecord(v.solved)) {
      for (const [k, d] of Object.entries(v.solved)) if (typeof d === "string") solved[k] = d;
    }
    const days = Array.isArray(v.days) ? v.days.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
    return { best, solved, days };
  } catch {
    return EMPTY_TRAIN;
  }
}

function withDay(days: string[], day: string): string[] {
  if (days.includes(day)) return days;
  return [...days, day].sort().slice(-MAX_DAYS);
}

export function applyDrillScore(state: TrainState, drill: DrillId, score: number, day: string): { state: TrainState; newBest: boolean } {
  const prev = state.best[drill];
  const newBest = prev === undefined || score > prev;
  return {
    newBest,
    state: { ...state, best: newBest ? { ...state.best, [drill]: score } : state.best, days: withDay(state.days, day) },
  };
}

export function applyPuzzleSolve(state: TrainState, puzzleId: string, day: string): TrainState {
  if (state.solved[puzzleId]) return state;
  return { ...state, solved: { ...state.solved, [puzzleId]: day }, days: withDay(state.days, day) };
}

/** Consecutive training days ending today, or ending yesterday if today is still open. */
export function trainStreak(days: readonly string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDaysToKey(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export function readTrain(): TrainState {
  try {
    return parseTrain(localStorage.getItem(TRAIN_KEY));
  } catch {
    return EMPTY_TRAIN;
  }
}

export function writeTrain(state: TrainState): void {
  try {
    localStorage.setItem(TRAIN_KEY, JSON.stringify(state));
  } catch {
    // Private mode or storage full: the drill still works, it just won't remember.
  }
}
