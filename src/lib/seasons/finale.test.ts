import { describe, expect, it } from "vitest";
import { BOARD_LIMIT, finalWeekOpen, nextSeasonName, parseSeasonId, seasonBeforeUpcoming, seasonRecap } from "./finale";
import type { WeekView } from "./status";

const weeks = [
  { week: 1, title: "Price a put from a call" },
  { week: 2, title: "Black-Scholes call" },
  { week: 3, title: "Call delta" },
];

describe("nextSeasonName", () => {
  it("counts up from a numbered season and falls back otherwise", () => {
    expect(nextSeasonName("Season 1")).toBe("Season 2");
    expect(nextSeasonName("season 9")).toBe("Season 10");
    expect(nextSeasonName("Winter league")).toBe("the next season");
  });
});

describe("finalWeekOpen", () => {
  const challenges = [
    { week: 2, opens_at: "2026-12-07T05:00:00Z" },
    { week: 3, opens_at: "2026-12-14T05:00:00Z" },
    { week: 1, opens_at: "2026-11-30T05:00:00Z" },
  ];
  it("is false until the last week opens, whatever order the weeks come in", () => {
    expect(finalWeekOpen(new Date("2026-12-14T04:59:59Z"), challenges)).toBe(false);
    expect(finalWeekOpen(new Date("2026-12-14T05:00:00Z"), challenges)).toBe(true);
  });
  it("is false with no challenges", () => {
    expect(finalWeekOpen(new Date(), [])).toBe(false);
  });
});

describe("seasonBeforeUpcoming", () => {
  const s1 = { id: "s1-2026", starts_on: "2026-11-30", ends_on: "2026-12-20" };
  const s2 = { id: "s2-2027", starts_on: "2027-02-01", ends_on: "2027-02-21" };
  const all = [s2, s1];

  it("keeps the ended season's list while the next one is scheduled but not started", () => {
    expect(seasonBeforeUpcoming(all, s2, "2027-01-10")?.id).toBe("s1-2026");
    expect(seasonBeforeUpcoming(all, s2, "2027-01-31")?.id).toBe("s1-2026");
  });

  it("lets go once the next season starts, and never during a live season", () => {
    expect(seasonBeforeUpcoming(all, s2, "2027-02-01")).toBeNull();
    expect(seasonBeforeUpcoming(all, s1, "2026-12-10")).toBeNull();
  });

  it("has nothing to offer before any season has ended", () => {
    expect(seasonBeforeUpcoming([s1], s1, "2026-11-20")).toBeNull();
    expect(seasonBeforeUpcoming([], null, "2026-11-20")).toBeNull();
  });
});

describe("seasonRecap", () => {
  it("adds up official scores, finds the student's rank and counts the board", () => {
    const views: WeekView[] = [
      { kind: "scored", score: 82.5, seasonRank: 2 },
      { kind: "pending_review" },
      { kind: "closed" },
    ];
    const board = [{ rank: 1, is_you: false }, { rank: 2, is_you: true }, { rank: 3, is_you: false }];
    const recap = seasonRecap(weeks, views, board, 100);
    expect(recap.weeks.map((w) => [w.week, w.outcome, w.score])).toEqual([
      [1, "scored", 82.5],
      [2, "checking", null],
      [3, "missed", null],
    ]);
    expect(recap).toMatchObject({ scored: 1, points: 82.5, max: 300, rank: 2, ranked: 3, pending: true, played: true });
  });

  it("treats a scored week with no number as scored but worth nothing", () => {
    const recap = seasonRecap(weeks.slice(0, 1), [{ kind: "scored", score: null, seasonRank: null }], [], 100);
    expect(recap.weeks[0]).toMatchObject({ outcome: "scored", score: null });
    expect(recap.points).toBe(0);
    expect(recap.rank).toBeNull();
  });

  it("says the student didn't play when every week was missed or expired", () => {
    const recap = seasonRecap(weeks, [{ kind: "closed" }, { kind: "expired" }, { kind: "closed" }], [], 100);
    expect(recap.played).toBe(false);
    expect(recap.pending).toBe(false);
    expect(recap.scored).toBe(0);
  });

  it("doesn't claim a player count when the board is cut off at its limit", () => {
    const full = Array.from({ length: BOARD_LIMIT }, (_, i) => ({ rank: i + 1, is_you: i === 4 }));
    const recap = seasonRecap(weeks, [{ kind: "scored", score: 90, seasonRank: 5 }], full, 100);
    expect(recap.rank).toBe(5);
    expect(recap.ranked).toBeNull();
  });
});

describe("parseSeasonId", () => {
  it("accepts seeded ids and rejects anything else", () => {
    expect(parseSeasonId("s1-2026")).toBe("s1-2026");
    expect(parseSeasonId("S1")).toBeNull();
    expect(parseSeasonId("")).toBeNull();
    expect(parseSeasonId("x".repeat(41))).toBeNull();
    expect(parseSeasonId(42)).toBeNull();
    expect(parseSeasonId("s1;drop")).toBeNull();
  });
});
