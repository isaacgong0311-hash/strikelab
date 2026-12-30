import { describe, expect, it } from "vitest";
import { EMPTY_SAVED, MAX_SCORE, addPlay, parseBeat, parseDay, parseGuess, parseSaved, pointsFor, scoreOf, shareText, streakOf, type Play } from "./game";
import { choose, dateForDay, dayNumberFor, questionsFor, type Question } from "./questions";

const q = (answer: number): Question => ({ category: "Time", prompt: "", unit: "", answer, why: "" });

describe("the daily five", () => {
  it("gives five clean, positive questions every day for three years", () => {
    for (let day = 1; day <= 1095; day++) {
      const qs = questionsFor(day);
      expect(qs).toHaveLength(5);
      for (const item of qs) {
        expect(Number.isFinite(item.answer) && item.answer > 0, `#${day} ${item.prompt}`).toBe(true);
        expect(`${item.prompt} ${item.why}`).not.toMatch(/NaN|undefined|Infinity/);
        if (item.unit === "%") expect(item.answer).toBeLessThanOrEqual(100);
        expect(pointsFor(item, { guess: item.answer, bet: "tight" })).toBe(100);
      }
    }
  });
  it("is the same for everyone, and different the next day", () => {
    expect(questionsFor(12)).toEqual(questionsFor(12));
    expect(questionsFor(12)[0].prompt).not.toBe(questionsFor(13)[0].prompt);
  });
  it("matches answers worked out by hand", () => {
    const find = (re: RegExp) => {
      for (let day = 1; day < 4000; day++) for (const item of questionsFor(day)) if (re.test(item.prompt)) return item.answer;
      throw new Error(`no question matches ${re}`);
    };
    expect(find(/seconds are in 7 days/)).toBe(604_800);
    expect(find(/^23 people are in a room/)).toBe(50.7);
    expect(find(/open 100 chests/)).toBe(63.4);
    expect(find(/die 4 times/)).toBe(51.8);
    expect(find(/from 1 to 100/)).toBe(5050);
    expect(find(/line up 5 books/)).toBe(120);
    expect(find(/day 31 alone/)).toBe(10_737_418.24);
    expect(find(/6-sided die/)).toBe(14.7);
    expect(find(/get 7 or more right/)).toBe(17.2);
    expect(find(/^\$1,000 grows 7% every year.*after 30/)).toBe(7612);
    expect(choose(30, 3)).toBe(4060);
  });
  it("numbers days from the epoch", () => {
    expect(dayNumberFor("2026-12-29")).toBe(1);
    expect(dayNumberFor("2026-01-01")).toBe(1);
    expect(dayNumberFor("2027-01-01")).toBe(4);
    expect(dateForDay(4)).toBe("2027-01-01");
  });
});

describe("scoring", () => {
  it("pays the bet when the guess is inside it, and nothing when it isn't", () => {
    expect(pointsFor(q(100), { guess: 105, bet: "tight" })).toBe(100);
    expect(pointsFor(q(100), { guess: 95, bet: "tight" })).toBe(100);
    expect(pointsFor(q(100), { guess: 106, bet: "tight" })).toBe(0);
    expect(pointsFor(q(100), { guess: 120, bet: "close" })).toBe(60);
    expect(pointsFor(q(100), { guess: 50, bet: "loose" })).toBe(30);
    expect(pointsFor(q(100), { guess: 151, bet: "loose" })).toBe(0);
  });
  it("reads the ways people type numbers", () => {
    expect(parseGuess("604,800")).toBe(604_800);
    expect(parseGuess("$1.5k")).toBe(1500);
    expect(parseGuess("2M")).toBe(2_000_000);
    expect(parseGuess("35%")).toBe(35);
    for (const bad of ["", "abc", "-5", "0", "1e9", "1.2.3"]) expect(parseGuess(bad)).toBeNull();
  });
});

describe("saved games", () => {
  const play: Play = { guess: 5, bet: "loose" };
  it("counts a streak only for days finished on time", () => {
    let s = EMPTY_SAVED;
    for (let i = 0; i < 5; i++) s = addPlay(s, 3, 3, play);
    expect(s.onTime).toEqual([3]);
    expect(addPlay(s, 3, 3, play)).toBe(s);
    for (let i = 0; i < 5; i++) s = addPlay(s, 2, 3, play);
    expect(s.onTime).toEqual([3]);
    expect(streakOf([1, 2, 3], 3)).toBe(3);
    expect(streakOf([1, 2, 3], 4)).toBe(3);
    expect(streakOf([1, 2, 3], 5)).toBe(0);
  });
  it("drops anything malformed", () => {
    expect(parseSaved("{oops")).toEqual(EMPTY_SAVED);
    expect(parseSaved('{"plays":{"1":[{"guess":"x","bet":"tight"}],"2":[{"guess":4,"bet":"loose"}]},"onTime":["a",2]}'))
      .toEqual({ plays: { 2: [{ guess: 4, bet: "loose" }] }, onTime: [2] });
  });
});

describe("sharing", () => {
  it("shows the score and shape, never an answer", () => {
    const qs = [10_001, 20_002, 30_003, 40_004, 50_005].map(q);
    const plays: Play[] = [{ guess: 10_001, bet: "tight" }, { guess: 20_002, bet: "close" }, { guess: 30_003, bet: "loose" }, { guess: 1, bet: "loose" }, { guess: 50_005, bet: "tight" }];
    expect(scoreOf(qs, plays)).toBe(290);
    const text = shareText(9, qs, plays, 3);
    expect(text).toContain("Ballpark #9: 290/500");
    expect(text).toContain("🟩🟨🟧⬛🟩  3-day streak");
    for (const item of qs) expect(text).not.toContain(String(item.answer));
  });
  it("ignores links with impossible values", () => {
    expect(parseBeat("340")).toBe(340);
    for (const bad of [undefined, "505", "510", "-10", "x"]) expect(parseBeat(bad)).toBeNull();
    expect(parseDay("0")).toBeNull();
    expect(parseDay("12")).toBe(12);
    expect(MAX_SCORE).toBe(500);
  });
});
