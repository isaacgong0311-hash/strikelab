import type { SupabaseClient } from "@supabase/supabase-js";
import { addDaysToKey } from "@/lib/progress/streak";
import { isMissingSchemaError } from "@/lib/supabase/missingSchema";
import { LEARNER_KINDS, type ActivityKind } from "@/lib/activity/kinds";

/**
 * Usage and retention from activity_days (migration 0027), the numbers a
 * consumer investor asks for first: daily and weekly actives, week-over-week
 * growth, n-day retention (D1, D7, D30) and weekly cohorts. A "learner" is a
 * device that did something (a lesson, a drill, a practice round), not one
 * that only loaded a page. Days are the device's own local days.
 */

export interface ActivityRow {
  device_id: string;
  day: string;
  kind: string;
}

export interface Rate {
  returned: number;
  eligible: number;
}

export interface CohortRow {
  /** Monday (UTC date key) of the week these learners first showed up. */
  week: string;
  size: number;
  /** Share (0 to 100) active in week 0, 1, 2…; null where that week hasn't happened yet. */
  weeks: (number | null)[];
}

export interface ActivityMetrics {
  daily: { day: string; visitors: number; learners: number }[];
  learnersToday: number;
  wau: number;
  wauPrev: number;
  /** Week-over-week change in weekly learners, percent; null when last week was zero. */
  wowPct: number | null;
  newLearnersWeek: number;
  visitorsWeek: number;
  totalLearners: number;
  d1: Rate;
  d7: Rate;
  d30: Rate;
  cohorts: CohortRow[];
}

export const COHORT_WEEKS = 6;

/** Monday of the week containing `key`. */
export function mondayOf(key: string): string {
  const dow = new Date(`${key}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDaysToKey(key, -((dow + 6) % 7));
}

function inRange(day: string, from: string, to: string): boolean {
  return day >= from && day <= to;
}

export function computeActivityMetrics(rows: readonly ActivityRow[], today: string, dailyWindow = 28): ActivityMetrics {
  const visitorDays = new Map<string, Set<string>>(); // day -> devices
  const learnerDays = new Map<string, Set<string>>(); // device -> days
  for (const r of rows) {
    if (!visitorDays.has(r.day)) visitorDays.set(r.day, new Set());
    visitorDays.get(r.day)!.add(r.device_id);
    if (LEARNER_KINDS.has(r.kind as ActivityKind)) {
      if (!learnerDays.has(r.device_id)) learnerDays.set(r.device_id, new Set());
      learnerDays.get(r.device_id)!.add(r.day);
    }
  }

  const learnersOn = (day: string) => [...learnerDays.values()].filter((days) => days.has(day)).length;
  const learnersBetween = (from: string, to: string) =>
    [...learnerDays.values()].filter((days) => [...days].some((d) => inRange(d, from, to))).length;

  const daily = Array.from({ length: dailyWindow }, (_, i) => {
    const day = addDaysToKey(today, i - (dailyWindow - 1));
    return { day, visitors: visitorDays.get(day)?.size ?? 0, learners: learnersOn(day) };
  });

  const weekStart = addDaysToKey(today, -6);
  const prevStart = addDaysToKey(today, -13);
  const prevEnd = addDaysToKey(today, -7);
  const wau = learnersBetween(weekStart, today);
  const wauPrev = learnersBetween(prevStart, prevEnd);

  const firstDay = new Map<string, string>();
  for (const [device, days] of learnerDays) firstDay.set(device, [...days].sort()[0]);

  const dayN = (n: number): Rate => {
    let eligible = 0;
    let returned = 0;
    for (const [device, first] of firstDay) {
      const target = addDaysToKey(first, n);
      if (target > today) continue;
      eligible += 1;
      if (learnerDays.get(device)!.has(target)) returned += 1;
    }
    return { returned, eligible };
  };

  const byCohort = new Map<string, string[]>();
  for (const [device, first] of firstDay) {
    const week = mondayOf(first);
    if (!byCohort.has(week)) byCohort.set(week, []);
    byCohort.get(week)!.push(device);
  }
  const cohorts: CohortRow[] = [...byCohort.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 8)
    .map(([week, devices]) => ({
      week,
      size: devices.length,
      weeks: Array.from({ length: COHORT_WEEKS }, (_, i) => {
        const from = addDaysToKey(week, 7 * i);
        if (from > today) return null;
        const to = addDaysToKey(from, 6);
        const active = devices.filter((d) => [...learnerDays.get(d)!].some((day) => inRange(day, from, to))).length;
        return Math.round((active / devices.length) * 100);
      }),
    }));

  let visitorsWeek = 0;
  const weekVisitors = new Set<string>();
  for (const [day, devices] of visitorDays) if (inRange(day, weekStart, today)) devices.forEach((d) => weekVisitors.add(d));
  visitorsWeek = weekVisitors.size;

  return {
    daily,
    learnersToday: learnersOn(today),
    wau,
    wauPrev,
    wowPct: wauPrev > 0 ? Math.round(((wau - wauPrev) / wauPrev) * 1000) / 10 : null,
    newLearnersWeek: [...firstDay.values()].filter((d) => inRange(d, weekStart, today)).length,
    visitorsWeek,
    totalLearners: firstDay.size,
    d1: dayN(1),
    d7: dayN(7),
    d30: dayN(30),
    cohorts,
  };
}

/** "42% (21 of 50)", or "Not enough data" before anyone is eligible. */
export function formatRate(r: Rate): string {
  if (r.eligible === 0) return "Not enough data";
  return `${Math.round((r.returned / r.eligible) * 100)}% (${r.returned} of ${r.eligible})`;
}

export type ActivityLoad = { status: "missing" } | { status: "error"; message: string } | { status: "ok"; metrics: ActivityMetrics; rows: number };

/** Reads the last 120 days, a page at a time (PostgREST caps a response at 1,000 rows). */
export async function loadActivityMetrics(admin: SupabaseClient, now: Date = new Date()): Promise<ActivityLoad> {
  const today = now.toISOString().slice(0, 10);
  const since = addDaysToKey(today, -120);
  const rows: ActivityRow[] = [];
  const page = 1000;
  for (let from = 0; from < 200_000; from += page) {
    const { data, error } = await admin
      .from("activity_days")
      .select("device_id, day, kind")
      .gte("day", since)
      .order("day", { ascending: true })
      .order("device_id", { ascending: true })
      .order("kind", { ascending: true })
      .range(from, from + page - 1);
    if (error) return isMissingSchemaError(error) ? { status: "missing" } : { status: "error", message: error.message };
    rows.push(...((data ?? []) as ActivityRow[]));
    if (!data || data.length < page) break;
  }
  return { status: "ok", metrics: computeActivityMetrics(rows, today), rows: rows.length };
}
