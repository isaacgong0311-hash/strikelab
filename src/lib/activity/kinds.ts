/**
 * Kinds of activity counted in activity_days (migration 0027). "visit" is any
 * page view; everything else is a learner doing something. Retention is
 * measured on the learner kinds, so a bounce never counts as a returning
 * student.
 */
export const ACTIVITY_KINDS = [
  "visit",
  "lesson",
  "session",
  "practice",
  "season",
  "train_sprint",
  "train_market",
  "train_puzzle",
] as const;

export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export function isActivityKind(value: unknown): value is ActivityKind {
  return typeof value === "string" && (ACTIVITY_KINDS as readonly string[]).includes(value);
}

export const LEARNER_KINDS: ReadonlySet<ActivityKind> = new Set(ACTIVITY_KINDS.filter((k) => k !== "visit"));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isDeviceId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** A local day key is accepted only within a day of the server's UTC date (time zones span about ±14h). */
export function isPlausibleDay(day: unknown, now: Date = new Date()): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const t = Date.parse(`${day}T00:00:00Z`);
  if (!Number.isFinite(t)) return false;
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.abs(t - today) <= 86_400_000;
}
