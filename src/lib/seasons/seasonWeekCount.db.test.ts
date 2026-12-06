import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../../supabase/testing/db";

const ROOT = join(__dirname, "..", "..", "..");
const SEED = readFileSync(join(ROOT, "supabase", "seed", "season-1.sql"), "utf8");
const COUNT = readFileSync(join(ROOT, "scripts", "metrics", "season-week-count.sql"), "utf8");

type Row = {
  week: string;
  closes_at_eastern: string | null;
  started: string | number;
  submitted: string | number;
  officially_scored: string | number;
  pending_review: string | number;
  mean_official_score: string | number | null;
};

async function attempt(
  db: Awaited<ReturnType<typeof createTestDb>>["db"],
  userId: string,
  challenge: string,
  fields: { submitted?: boolean; status?: string; score?: number | null },
) {
  await db.query(
    `insert into season_attempts (user_id, challenge_id, deadline, submitted_at, status, official_score)
     values ($1, $2, now() + interval '1 hour', $3, $4, $5)`,
    [userId, challenge, fields.submitted ? new Date().toISOString() : null, fields.status ?? "started", fields.score ?? null],
  );
}

describe("scripts/metrics/season-week-count.sql", () => {
  it("counts started, submitted and officially scored per week, and distinct students overall", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const [a, b, c] = [await t.user(), await t.user(), await t.user()];

    // Week 1: a scored 80, b scored 60, c only started.
    await attempt(t.db, a, "s1-2026-w1", { submitted: true, status: "scored", score: 80 });
    await attempt(t.db, b, "s1-2026-w1", { submitted: true, status: "scored", score: 60 });
    await attempt(t.db, c, "s1-2026-w1", {});
    // Week 2: a again, waiting on review. A 'submitted' row with a stray score
    // is not official (the leaderboard needs status 'scored').
    await attempt(t.db, a, "s1-2026-w2", { submitted: true, status: "pending_review" });
    await attempt(t.db, c, "s1-2026-w2", { submitted: true, status: "submitted", score: 50 });

    const rows = (await t.db.query<Row>(COUNT)).rows;
    const counts = rows.map((r) => [
      r.week,
      Number(r.started),
      Number(r.submitted),
      Number(r.officially_scored),
      Number(r.pending_review),
      r.mean_official_score === null ? null : Number(r.mean_official_score),
    ]);
    expect(counts).toEqual([
      ["1", 3, 2, 2, 0, 70],
      ["2", 2, 2, 0, 1, null],
      ["3", 0, 0, 0, 0, null],
      ["all weeks (distinct students)", 3, 3, 2, 1, null],
    ]);
    expect(rows[0].closes_at_eastern).toBe("2026-12-06 23:59");
  });

  it("shows every week with zeros, not missing rows, before anyone starts", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const rows = (await t.db.query<Row>(COUNT)).rows;
    expect(rows.map((r) => [r.week, Number(r.started)])).toEqual([
      ["1", 0],
      ["2", 0],
      ["3", 0],
      ["all weeks (distinct students)", 0],
    ]);
  });
});
