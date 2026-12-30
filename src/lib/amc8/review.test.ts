import { describe, expect, it } from "vitest";
import { daysBetween, isSorted, parseMisses, planFor, planText, summarize, testDays, type Miss } from "./review";

const MISSES: Miss[] = [
  { n: 4, cause: "slip" }, { n: 9, cause: "misread" }, { n: 17, cause: "stuck", topic: "geometry" },
  { n: 20, cause: "stuck", topic: "counting" }, { n: 22, cause: "stuck", topic: "counting" }, { n: 25, cause: "time" },
];

describe("AMC 8 practice-test review", () => {
  it("scores one point per problem and counts only slips and misreads as known", () => {
    const s = summarize(MISSES);
    expect(s.score).toBe(19);
    expect(s.known).toBe(2);
    expect(s.counts.map((c) => c.problems.length)).toEqual([1, 1, 1, 3]);
  });

  it("asks for a topic only when the student didn't know how", () => {
    expect(isSorted({ n: 1 })).toBe(false);
    expect(isSorted({ n: 1, cause: "slip" })).toBe(true);
    expect(isSorted({ n: 1, cause: "stuck" })).toBe(false);
    expect(isSorted({ n: 1, cause: "stuck", topic: "number" })).toBe(true);
  });

  it("plans the known points first, then the weakest topic, and ends the day before", () => {
    const plan = planFor(MISSES, "2026-12-30", "2027-01-21");
    expect(plan.map((s) => s.title)).toEqual([
      "Get back the points you already knew", "Counting and probability", "Geometry", "Practice your pace",
      "Do they stick?", "Take another full practice test", "The day before",
    ]);
    expect(plan[0].date).toBe("2026-12-30");
    expect(plan.at(-1)!.date).toBe("2027-01-20");
    expect(plan[0].body).toContain("#4, #9");
    expect(plan[3].body).toContain("in 16 minutes");
  });

  it("never doubles up a day or runs past the test, however late the student starts", () => {
    for (let left = 1; left <= 40; left++) {
      const testDay = new Date(Date.UTC(2027, 0, 1 + left)).toISOString().slice(0, 10);
      const dates = planFor(MISSES, "2027-01-01", testDay).map((s) => s.date);
      expect(new Set(dates).size).toBe(dates.length);
      expect([...dates].sort()).toEqual(dates);
      expect(daysBetween(dates.at(-1)!, testDay)).toBe(1);
    }
    expect(planFor(MISSES, "2027-01-21", "2027-01-21")).toEqual([]);
  });

  it("offers only test days still ahead", () => {
    expect(testDays("2026-12-30")).toHaveLength(7);
    expect(testDays("2027-01-25")).toEqual(["2027-01-26", "2027-01-27"]);
    expect(testDays("2027-02-01")).toEqual([]);
  });

  it("ignores damaged saved data", () => {
    expect(parseMisses("{bad")).toEqual([]);
    expect(parseMisses('[{"n":30},{"n":3,"cause":"nope"},{"n":3},null,{"n":2,"cause":"slip"}]'))
      .toEqual([{ n: 2, cause: "slip", topic: undefined }, { n: 3, cause: undefined, topic: undefined }]);
  });

  it("copies a plan a parent can read", () => {
    const text = planText(MISSES, planFor(MISSES, "2026-12-30", "2027-01-21"));
    expect(text).toContain("19/25. 2 of my 6 misses were problems I knew how to do.");
    expect(text).toContain("Wed, Dec 30: Get back the points you already knew.");
  });
});
