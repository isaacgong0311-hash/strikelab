/**
 * Practice-test review for the AMC 8: 25 problems, 40 minutes, one point each,
 * nothing taken off for a wrong answer. The student says which problems they
 * missed and why; everything else is computed here. No problem text is stored
 * or shown, because the problems belong to the MAA.
 */
export const PROBLEMS = 25;
export const MINUTES = 40;
export const TEST_WINDOW = { first: "2027-01-21", last: "2027-01-27" };

export const CAUSES = [
  { id: "slip", label: "Made a slip", known: true },
  { id: "misread", label: "Misread it", known: true },
  { id: "time", label: "Ran out of time", known: false },
  { id: "stuck", label: "Didn't know how", known: false },
] as const;
export type CauseId = (typeof CAUSES)[number]["id"];

export const TOPICS = [
  { id: "number", label: "Numbers and arithmetic" },
  { id: "algebra", label: "Algebra and ratios" },
  { id: "geometry", label: "Geometry" },
  { id: "counting", label: "Counting and probability" },
] as const;
export type TopicId = (typeof TOPICS)[number]["id"];

export interface Miss { n: number; cause?: CauseId; topic?: TopicId }

const listed = (misses: Miss[]) => misses.map((m) => `#${m.n}`).join(", ");
const isKnown = (m: Miss) => m.cause === "slip" || m.cause === "misread";

/** A miss is sorted once it has a cause, plus a topic when the cause is "didn't know how". */
export const isSorted = (m: Miss) => !!m.cause && (m.cause !== "stuck" || !!m.topic);

export function summarize(misses: Miss[]) {
  return {
    score: PROBLEMS - misses.length,
    known: misses.filter(isKnown).length,
    counts: CAUSES.map((c) => ({ ...c, problems: misses.filter((m) => m.cause === c.id).map((m) => m.n) })),
  };
}

// ── Dates are plain YYYY-MM-DD strings, counted in UTC so no time zone shifts them ──
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000);
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * 86_400_000).toISOString().slice(0, 10);
export const showDate = (iso: string) =>
  new Date(utc(iso)).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** Test days still ahead. Empty once the window has passed. */
export function testDays(today: string): string[] {
  const all = Array.from({ length: daysBetween(TEST_WINDOW.first, TEST_WINDOW.last) + 1 }, (_, i) => addDays(TEST_WINDOW.first, i));
  return all.filter((d) => d > today);
}

export interface Session { date: string; title: string; body: string }

/** Turns the misses into dated sessions, the cheapest points first, ending the day before the test. */
export function planFor(misses: Miss[], today: string, testDay: string): Session[] {
  const known = misses.filter(isKnown);
  const time = misses.filter((m) => m.cause === "time");
  const stuck = misses.filter((m) => m.cause === "stuck");
  const byTopic = TOPICS.map((t) => ({ ...t, misses: stuck.filter((m) => m.topic === t.id) }))
    .filter((t) => t.misses.length > 0)
    .sort((a, b) => b.misses.length - a.misses.length);

  const work: Omit<Session, "date">[] = [];
  if (known.length) work.push({
    title: "Get back the points you already knew",
    body: `Redo ${listed(known)} with no clock. Underline what the question asks for first. Then find the exact line where your old work went wrong.`,
  });
  for (const t of byTopic) work.push({
    title: t.label,
    body: `Read one solution to ${listed(t.misses)}, close it, and solve the problem again on a blank page. Then find three more like it.`,
  });
  if (time.length) work.push({
    title: "Practice your pace",
    body: `First try ${listed(time)} with no clock, to see if you can do them. Then do 10 problems from another test in ${(MINUTES / PROBLEMS) * 10} minutes, your share of the real clock.`,
  });
  if (stuck.length) work.push({
    title: "Do they stick?",
    body: `Solve ${listed(stuck)} again without looking anything up. Any you can't finish goes on tomorrow's list.`,
  });
  work.push({
    title: "Take another full practice test",
    body: `${PROBLEMS} problems, ${MINUTES} minutes, no breaks. Then sort your misses here again and compare.`,
  });
  const last = {
    title: "The day before",
    body: "Reread your slips and stop there. Tomorrow, answer all 25: a wrong answer costs nothing, so never leave a blank.",
  };

  // One session a day at most. With too few days left, keep the first ones: they're the cheapest points.
  const lastDay = daysBetween(today, testDay) - 1;
  if (lastDay < 0) return [];
  const kept = work.slice(0, lastDay);
  const sessions = kept.map((s, i) => ({ ...s, date: addDays(today, Math.floor((i * lastDay) / kept.length)) }));
  return [...sessions, { ...last, date: addDays(today, lastDay) }];
}

export function planText(misses: Miss[], sessions: Session[]): string {
  const { score, known } = summarize(misses);
  return [
    `AMC 8 practice test: ${score}/${PROBLEMS}. ${known} of my ${misses.length} misses were problems I knew how to do.`,
    ...sessions.map((s) => `${showDate(s.date)}: ${s.title}. ${s.body}`),
    "Made at https://strikelab.dev/amc8",
  ].join("\n\n");
}

// ── Saved on this device only ────────────────────────────────────
export const REVIEW_KEY = "strikelab_amc8_review_v1";
export function parseMisses(raw: string | null): Miss[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    const seen = new Set<number>();
    return v.flatMap((m): Miss[] => {
      if (!m || !Number.isInteger(m.n) || m.n < 1 || m.n > PROBLEMS || seen.has(m.n)) return [];
      seen.add(m.n);
      return [{
        n: m.n,
        cause: CAUSES.find((c) => c.id === m.cause)?.id,
        topic: TOPICS.find((t) => t.id === m.topic)?.id,
      }];
    }).sort((a, b) => a.n - b.n);
  } catch {
    return [];
  }
}
