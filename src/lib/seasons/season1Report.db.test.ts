import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../../supabase/testing/db";

const ROOT = join(__dirname, "..", "..", "..");
const SEED = readFileSync(join(ROOT, "supabase", "seed", "season-1.sql"), "utf8");
const REPORT = readFileSync(join(ROOT, "scripts", "metrics", "season-1-report.sql"), "utf8");

type TestDb = Awaited<ReturnType<typeof createTestDb>>;
type Row = { ord: number; section: string; metric: string; value: string | number; out_of: string | number | null; pct: string | number | null };

async function signedUp(t: TestDb, on: string, handle?: string) {
  const id = await t.user();
  await t.db.query("update auth.users set created_at = $2 where id = $1", [id, on]);
  if (handle) await t.db.query("update profiles set handle = $2 where id = $1", [id, handle]);
  return id;
}

async function attempt(t: TestDb, userId: string, challenge: string, status = "started", score: number | null = null) {
  await t.db.query(
    `insert into season_attempts (user_id, challenge_id, deadline, submitted_at, status, official_score)
     values ($1, $2, now() + interval '1 hour', $3, $4, $5)`,
    [userId, challenge, status === "started" ? null : new Date().toISOString(), status, score],
  );
}

async function chapter(t: TestDb, teacher: string, code: string, students: string[]) {
  const { rows } = await t.db.query<{ id: string }>(
    "insert into classes (teacher_id, name, join_code) values ($1, $2, $2) returning id",
    [teacher, code],
  );
  for (const s of students) await t.db.query("insert into class_members (class_id, student_id) values ($1, $2)", [rows[0].id, s]);
}

async function verified(t: TestDb, userId: string, kind: string, subject: string, reviewer: string) {
  await t.db.query(
    "insert into verifications (user_id, kind, subject_id, reviewer_id, parent_consent_recorded) values ($1, $2, $3, $4, true)",
    [userId, kind, subject, reviewer],
  );
}

function table(rows: Row[]) {
  return rows.map((r) => [
    r.ord,
    Number(r.value),
    r.out_of === null ? null : Number(r.out_of),
    r.pct === null ? null : Number(r.pct),
  ]);
}

describe("scripts/metrics/season-1-report.sql", () => {
  it("reports the funnel with each number's denominator", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    // A season that isn't Season 1: its attempts must not count.
    await t.db.exec(`
      insert into seasons (id, title, starts_on, ends_on) values ('s0-2026', 'Rehearsal', '2026-11-01', '2026-11-07');
      insert into season_challenges (id, season_id, week, template_slug, opens_at, closes_at, time_limit_minutes)
      values ('s0-2026-w1', 's0-2026', 1, 'put-call-parity', '2026-11-01', '2026-11-07', 60);
    `);

    // Sign-ups since Nov 1 00:00 New York: a, b, c, d, e and the leader.
    const a = await signedUp(t, "2026-11-15T12:00:00Z", "alpha");
    const b = await signedUp(t, "2026-11-20T12:00:00Z", "bravo");
    const c = await signedUp(t, "2026-12-02T12:00:00Z");
    const d = await signedUp(t, "2026-11-01T04:00:00Z"); // exactly midnight in New York (EDT)
    const e = await signedUp(t, "2026-11-25T12:00:00Z");
    const leader = await signedUp(t, "2026-11-10T12:00:00Z");
    // Older accounts: one minute before midnight in New York doesn't count.
    const old = await signedUp(t, "2026-10-01T12:00:00Z", "oldtimer");
    const teacher = await signedUp(t, "2026-11-01T03:59:00Z");

    // a: every week, two official scores, week 3 waiting on a review.
    await attempt(t, a, "s1-2026-w1", "scored", 80);
    await attempt(t, a, "s1-2026-w2", "scored", 70);
    await attempt(t, a, "s1-2026-w3", "pending_review");
    // b: submitted week 1 but the scorer hasn't run; started week 3.
    await attempt(t, b, "s1-2026-w1", "submitted");
    await attempt(t, b, "s1-2026-w3");
    // c: started weeks 2 and 3, never week 1. e: only week 3, marked scored
    // with no score (not official).
    await attempt(t, c, "s1-2026-w2");
    await attempt(t, c, "s1-2026-w3");
    await attempt(t, e, "s1-2026-w3", "scored", null);
    // old: scored week 1, started week 2. d only played the other season.
    await attempt(t, old, "s1-2026-w1", "scored", 90);
    await attempt(t, old, "s1-2026-w2");
    await attempt(t, d, "s0-2026-w1", "scored", 100);

    // Two chapters have players (a sits in both); the leader's has only d.
    await chapter(t, teacher, "CHAP01", [a, b, d]);
    await chapter(t, teacher, "CHAP02", [old, a]);
    await chapter(t, leader, "CHAP03", [d]);

    // Record links: a's is live, b's was revoked, d's doesn't count (not a player).
    for (const [u, revoked] of [[a, null], [b, "2026-12-03T00:00:00Z"], [d, null]] as const) {
      await t.db.query("insert into record_shares (user_id, token, revoked_at) values ($1, gen_random_uuid(), $2)", [u, revoked]);
    }
    // The board's top 10 is a (150) and old (90). a was signed off twice after
    // the board moved, which is still one student. old has only a capstone and
    // another season's placing, so isn't signed off for Season 1.
    await verified(t, a, "placing", "s1-2026:1", teacher);
    await verified(t, a, "placing", "s1-2026:2", teacher);
    await verified(t, old, "capstone", "s1-2026:2", teacher);
    await verified(t, old, "placing", "s2-2027:1", teacher);

    const rows = (await t.db.query<Row>(REPORT)).rows;
    expect(table(rows)).toEqual([
      [1, 6, null, null],
      [2, 1, 6, 16.7],
      [3, 5, 6, 83.3],
      [4, 2, 5, 40],
      [5, 4, 5, 80],
      [6, 5, null, null],
      [7, 4, 5, 80],
      [8, 2, 5, 40],
      [9, 3, null, null],
      [10, 2, 3, 66.7],
      [11, 2, 3, 66.7],
      [12, 1, 3, 33.3],
      [13, 2, null, null],
      [14, 3, 5, 60],
      [15, 1, 5, 20],
      [16, 2, null, null],
      [17, 1, 2, 50],
      [18, 1, null, null],
      [19, 1, null, null],
    ]);
    expect(rows.map((r) => r.section)).toEqual([
      "sign-ups", "sign-ups", "sign-ups", "sign-ups", "sign-ups",
      "players", "players", "players",
      "return", "return", "return", "return",
      "chapters", "chapters", "records", "records", "records", "open", "open",
    ]);
  });

  it("returns every row with zeros, not missing rows or a divide-by-zero, before anyone plays", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const rows = (await t.db.query<Row>(REPORT)).rows;
    expect(rows).toHaveLength(19);
    expect(rows.every((r) => Number(r.value) === 0 && r.pct === null)).toBe(true);
  });
});
