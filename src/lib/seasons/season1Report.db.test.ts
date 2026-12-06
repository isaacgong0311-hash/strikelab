import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../../supabase/testing/db";

const ROOT = join(__dirname, "..", "..", "..");
const SEED = readFileSync(join(ROOT, "supabase", "seed", "season-1.sql"), "utf8");
const REPORT = readFileSync(join(ROOT, "scripts", "metrics", "season-1-report.sql"), "utf8");

type Db = Awaited<ReturnType<typeof createTestDb>>["db"];
type Row = { ord: number; section: string; metric: string; value: string | number; out_of: string | number | null; pct: string | number | null };

async function signedUp(t: Awaited<ReturnType<typeof createTestDb>>, on: string) {
  const id = await t.user();
  await t.db.query("update auth.users set created_at = $2 where id = $1", [id, on]);
  return id;
}

async function attempt(db: Db, userId: string, week: 1 | 2 | 3, status = "started", score: number | null = null) {
  await db.query(
    `insert into season_attempts (user_id, challenge_id, deadline, submitted_at, status, official_score)
     values ($1, $2, now() + interval '1 hour', $3, $4, $5)`,
    [userId, `s1-2026-w${week}`, status === "started" ? null : new Date().toISOString(), status, score],
  );
}

async function chapter(db: Db, teacher: string, code: string, students: string[]) {
  const { rows } = await db.query<{ id: string }>(
    "insert into classes (teacher_id, name, join_code) values ($1, $2, $2) returning id",
    [teacher, code],
  );
  for (const s of students) await db.query("insert into class_members (class_id, student_id) values ($1, $2)", [rows[0].id, s]);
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
    // Sign-ups since Nov 1 (New York): a, b, c, d. Older accounts: old, teacher.
    const [a, b, c, d] = [
      await signedUp(t, "2026-11-15T12:00:00Z"),
      await signedUp(t, "2026-11-20T12:00:00Z"),
      await signedUp(t, "2026-12-02T12:00:00Z"),
      // 00:30 New York on Nov 1 is still Oct 31 in UTC, and it counts.
      await signedUp(t, "2026-11-01T04:30:00Z"),
    ];
    const old = await signedUp(t, "2026-10-01T12:00:00Z");
    const teacher = await signedUp(t, "2026-10-31T23:00:00-04:00");
    await t.db.query("update profiles set handle = 'alpha' where id = $1", [a]);
    await t.db.query("update profiles set handle = 'bravo' where id = $1", [b]);

    // a: every week, scored twice, week 3 waiting on a review.
    await attempt(t.db, a, 1, "scored", 80);
    await attempt(t.db, a, 2, "scored", 70);
    await attempt(t.db, a, 3, "pending_review");
    // b: submitted week 1 but the scorer hasn't run; started week 3.
    await attempt(t.db, b, 1, "submitted");
    await attempt(t.db, b, 3);
    // c: only started week 2. d never played. old scored week 1, started week 2.
    await attempt(t.db, c, 2);
    await attempt(t.db, old, 1, "scored", 90);
    await attempt(t.db, old, 2);

    // Two chapters have players (a sits in both); a third has only d.
    await chapter(t.db, teacher, "CHAP01", [a, b, d]);
    await chapter(t.db, teacher, "CHAP02", [old, a]);
    await chapter(t.db, teacher, "CHAP03", [d]);

    // Record links: a's is live, b's was revoked, d's doesn't count (not a player).
    for (const [u, revoked] of [[a, null], [b, "2026-12-03T00:00:00Z"], [d, null]] as const) {
      await t.db.query("insert into record_shares (user_id, token, revoked_at) values ($1, gen_random_uuid(), $2)", [u, revoked]);
    }
    // Two Season 1 placings signed off; a capstone and another season's placing don't count.
    for (const [u, kind, subject] of [[a, "placing", "s1-2026:1"], [old, "placing", "s1-2026:2"], [b, "capstone", "cap-1"], [a, "placing", "s2-2027:1"]]) {
      await t.db.query(
        "insert into verifications (user_id, kind, subject_id, reviewer_id, parent_consent_recorded) values ($1, $2, $3, $4, true)",
        [u, kind, subject, teacher],
      );
    }

    const rows = (await t.db.query<Row>(REPORT)).rows;
    expect(table(rows)).toEqual([
      [1, 4, null, null],
      [2, 2, 4, 50],
      [3, 3, 4, 75],
      [4, 4, null, null],
      [5, 3, 4, 75],
      [6, 2, 4, 50],
      [7, 3, null, null],
      [8, 2, 3, 66.7],
      [9, 2, 3, 66.7],
      [10, 1, 3, 33.3],
      [11, 2, null, null],
      [12, 3, 4, 75],
      [13, 1, 4, 25],
      [14, 2, null, null],
      [15, 1, null, null],
      [16, 1, null, null],
    ]);
    expect(rows.map((r) => r.section)).toEqual([
      "sign-ups", "sign-ups", "sign-ups", "players", "players", "players",
      "return", "return", "return", "return", "chapters", "chapters",
      "records", "records", "open", "open",
    ]);
  });

  it("returns every row with zeros, not missing rows or a divide-by-zero, before anyone plays", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const rows = (await t.db.query<Row>(REPORT)).rows;
    expect(rows).toHaveLength(16);
    expect(rows.every((r) => Number(r.value) === 0 && r.pct === null)).toBe(true);
  });
});
