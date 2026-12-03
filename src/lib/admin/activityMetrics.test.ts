import { describe, expect, it } from "vitest";
import { computeActivityMetrics, formatRate, mondayOf, type ActivityRow } from "./activityMetrics";
import { isActivityKind, isDeviceId, isPlausibleDay } from "@/lib/activity/kinds";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";
const row = (device_id: string, day: string, kind = "train_puzzle"): ActivityRow => ({ device_id, day, kind });

describe("activity metrics", () => {
  it("finds the Monday of a week", () => {
    expect(mondayOf("2026-11-29")).toBe("2026-11-23"); // Sunday
    expect(mondayOf("2026-11-30")).toBe("2026-11-30"); // Monday
    expect(mondayOf("2026-12-02")).toBe("2026-11-30");
  });

  it("counts a visit as a visitor but never as a learner", () => {
    const m = computeActivityMetrics([row(A, "2026-11-29", "visit"), row(B, "2026-11-29", "lesson")], "2026-11-29");
    expect(m.daily.at(-1)).toEqual({ day: "2026-11-29", visitors: 2, learners: 1 });
    expect(m.totalLearners).toBe(1);
    expect(m.visitorsWeek).toBe(2);
  });

  it("measures exact-day D1 and D7 only for learners old enough to be eligible", () => {
    const rows = [
      row(A, "2026-11-01"), row(A, "2026-11-02"), row(A, "2026-11-08"),
      row(B, "2026-11-01"), row(B, "2026-11-03"),
      row(C, "2026-11-29"), // joined today: not eligible for anything yet
    ];
    const m = computeActivityMetrics(rows, "2026-11-29");
    expect(m.d1).toEqual({ returned: 1, eligible: 2 });
    expect(m.d7).toEqual({ returned: 1, eligible: 2 });
    expect(m.d30).toEqual({ returned: 0, eligible: 0 });
    expect(formatRate(m.d1)).toBe("50% (1 of 2)");
    expect(formatRate(m.d30)).toBe("Not enough data");
  });

  it("computes weekly actives and week-over-week growth", () => {
    const rows = [row(A, "2026-11-18"), row(B, "2026-11-20"), row(A, "2026-11-25"), row(B, "2026-11-26"), row(C, "2026-11-29")];
    const m = computeActivityMetrics(rows, "2026-11-29");
    expect(m.wauPrev).toBe(2);
    expect(m.wau).toBe(3);
    expect(m.wowPct).toBe(50);
    expect(m.newLearnersWeek).toBe(1);
  });

  it("builds weekly cohorts with unobserved weeks left empty", () => {
    const rows = [row(A, "2026-11-16"), row(A, "2026-11-24"), row(B, "2026-11-17"), row(C, "2026-11-24")];
    const m = computeActivityMetrics(rows, "2026-11-29");
    const first = m.cohorts.find((c) => c.week === "2026-11-16")!;
    expect(first.size).toBe(2);
    expect(first.weeks.slice(0, 3)).toEqual([100, 50, null]);
    const second = m.cohorts.find((c) => c.week === "2026-11-23")!;
    expect(second.weeks[0]).toBe(100);
    expect(second.weeks[1]).toBeNull();
  });
});

describe("activity input checks", () => {
  it("accepts only real kinds, UUIDs and a day near today", () => {
    expect(isActivityKind("train_sprint")).toBe(true);
    expect(isActivityKind("drop table")).toBe(false);
    expect(isDeviceId(A)).toBe(true);
    expect(isDeviceId("abc")).toBe(false);
    const now = new Date("2026-11-29T15:00:00Z");
    expect(isPlausibleDay("2026-11-29", now)).toBe(true);
    expect(isPlausibleDay("2026-11-30", now)).toBe(true);
    expect(isPlausibleDay("2026-11-27", now)).toBe(false);
    expect(isPlausibleDay("2026-13-01", now)).toBe(false);
  });
});
