import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../../supabase/testing/db";

const ROOT = join(__dirname, "..", "..", "..");
const SEED = readFileSync(join(ROOT, "supabase", "seed", "season-1.sql"), "utf8");
const OPTINS = readFileSync(join(ROOT, "scripts", "metrics", "next-season-optins.sql"), "utf8");

describe("season_interest (0028)", () => {
  it("lets a student add, read and remove only their own row", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const [me, other] = [await t.user(), await t.user()];

    await t.as(me, (tx) => tx.query("insert into season_interest (user_id, after_season_id) values ($1, 's1-2026')", [me]));
    await t.as(other, (tx) => tx.query("insert into season_interest (user_id, after_season_id) values ($1, 's1-2026')", [other]));

    // Someone else's row can't be added, seen or removed.
    await expect(t.as(me, (tx) => tx.query("insert into season_interest (user_id, after_season_id) values ($1, 's1-2026')", [other])))
      .rejects.toThrow(/row-level security/);
    const seen = await t.as(me, (tx) => tx.query<{ user_id: string }>("select user_id from season_interest"));
    expect(seen.rows.map((r) => r.user_id)).toEqual([me]);
    await t.as(me, (tx) => tx.query("delete from season_interest where user_id = $1", [other]));
    expect((await t.db.query("select 1 from season_interest where user_id = $1", [other])).rows).toHaveLength(1);

    // Their own goes when they ask.
    await t.as(me, (tx) => tx.query("delete from season_interest where user_id = $1", [me]));
    expect((await t.db.query("select 1 from season_interest where user_id = $1", [me])).rows).toHaveLength(0);
  });

  it("refuses an unknown season and a duplicate, and leaves with the account", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const me = await t.user();
    await expect(t.as(me, (tx) => tx.query("insert into season_interest (user_id, after_season_id) values ($1, 'no-such-season')", [me])))
      .rejects.toThrow(/foreign key/);
    await t.as(me, (tx) => tx.query("insert into season_interest (user_id, after_season_id) values ($1, 's1-2026')", [me]));
    await expect(t.as(me, (tx) => tx.query("insert into season_interest (user_id, after_season_id) values ($1, 's1-2026')", [me])))
      .rejects.toThrow(/duplicate key/);
    await t.db.query("delete from auth.users where id = $1", [me]);
    expect((await t.db.query("select 1 from season_interest")).rows).toHaveLength(0);
  });
});

describe("scripts/metrics/next-season-optins.sql", () => {
  it("counts players and opt-ins with a shared denominator, and lists only opted-in addresses", async () => {
    const t = await createTestDb();
    await t.db.exec(SEED);
    const [played, playedAndOptedIn, optedInOnly] = [await t.user(), await t.user(), await t.user()];
    await t.db.query("update auth.users set email = 'p' || left(id::text, 4) || '@example.test'");
    for (const u of [played, playedAndOptedIn]) {
      await t.db.query(
        `insert into season_attempts (user_id, challenge_id, deadline, submitted_at, status)
         values ($1, 's1-2026-w1', now(), now(), 'submitted')`, [u]);
    }
    for (const u of [playedAndOptedIn, optedInOnly]) {
      await t.db.query("insert into season_interest (user_id, after_season_id) values ($1, 's1-2026')", [u]);
    }
    const [counts, emails] = OPTINS.split(/;\s*\n/).map((q) => q.trim()).filter((q) => /select/i.test(q));
    const row = (await t.db.query<{ players: number; opted_in: number; players_opted_in: number }>(counts)).rows[0];
    expect([Number(row.players), Number(row.opted_in), Number(row.players_opted_in)]).toEqual([2, 2, 1]);
    const list = (await t.db.query<{ email: string }>(emails)).rows.map((r) => r.email);
    const expected = (await t.db.query<{ email: string }>(
      "select email from auth.users where id in ($1, $2)", [playedAndOptedIn, optedInOnly])).rows.map((r) => r.email);
    expect(list.sort()).toEqual(expected.sort());
  });
});
