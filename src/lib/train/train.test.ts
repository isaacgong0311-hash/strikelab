import { describe, expect, it } from "vitest";
import { seededRandom } from "./rng";
import { isRight, makeQuestion, parseTyped, summarize, type SprintMode } from "./mentalMath";
import {
  centredQuote,
  customerChance,
  fairValue,
  fillEdge,
  fillPnl,
  playStage,
  position,
  quoteError,
  rollDice,
  roundEdge,
  roundPnl,
  signed,
  type Fill,
} from "./market";
import { PUZZLES, dateForPuzzle, isCorrectAnswer, parseAnswer, puzzleByNumber, puzzleNumberFor } from "./puzzles";
import { EMPTY_TRAIN, applyDrillScore, applyPuzzleSolve, parseTrain, trainStreak } from "./storage";

describe("mental math sprint", () => {
  it.each<SprintMode>(["standard", "trader"])("%s questions always have a clean, non-negative answer", (mode) => {
    const rand = seededRandom(7);
    for (let i = 0; i < 2000; i++) {
      const q = makeQuestion(mode, rand);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(Math.round(q.answer * 100)).toBeCloseTo(q.answer * 100, 6);
      expect(isRight(q, String(q.answer))).toBe(true);
    }
  });

  it("standard mode sticks to the four operations", () => {
    const rand = seededRandom(3);
    const ops = new Set(Array.from({ length: 500 }, () => makeQuestion("standard", rand).op));
    expect([...ops].sort()).toEqual(["add", "div", "mul", "sub"]);
  });

  it("division and subtraction are the exact reverse of the forward question", () => {
    const rand = seededRandom(11);
    for (let i = 0; i < 500; i++) {
      const q = makeQuestion("trader", rand);
      if (q.op === "div") {
        const [a, b] = q.prompt.split(" ÷ ").map(Number);
        expect(a / b).toBe(q.answer);
      }
      if (q.op === "sub") {
        const [a, b] = q.prompt.split(" − ").map(Number);
        expect(a - b).toBe(q.answer);
      }
    }
  });

  it("reads typed answers leniently but never guesses", () => {
    expect(parseTyped("1,331")).toBe(1331);
    expect(parseTyped(" 12.5 ")).toBe(12.5);
    expect(parseTyped(".5")).toBe(0.5);
    expect(parseTyped("12a")).toBeNull();
    expect(parseTyped("")).toBeNull();
  });

  it("summarizes pace and the slowest operation first", () => {
    const s = summarize([
      { op: "add", correct: true, ms: 1000 },
      { op: "mul", correct: true, ms: 4000 },
      { op: "mul", correct: false, ms: 9000 },
    ], 120);
    expect(s.correct).toBe(2);
    expect(s.skipped).toBe(1);
    expect(s.pace).toBe(60);
    expect(s.byOp[0]).toEqual({ op: "mul", correct: 1, seconds: 4 });
  });
});

describe("dice market", () => {
  it("fair value is the seen dice plus 3.5 for each unseen one", () => {
    expect(fairValue([])).toBe(10.5);
    expect(fairValue([6])).toBe(13);
    expect(fairValue([1, 2])).toBe(6.5);
    expect(fairValue([1, 2, 3])).toBe(6);
  });

  it("rejects quotes the desk would not allow", () => {
    expect(quoteError({ bid: 10, ask: 11 })).toBeNull();
    expect(quoteError({ bid: 9, ask: 12 })).toBeNull();
    expect(quoteError({ bid: 11, ask: 10 })).toMatch(/below/);
    expect(quoteError({ bid: 8, ask: 12 })).toMatch(/caps/);
    expect(quoteError({ bid: 10.2, ask: 11 })).toMatch(/0.5/);
    expect(quoteError({ bid: Number.NaN, ask: 11 })).toMatch(/both/);
  });

  it("customers trade more on tighter markets", () => {
    expect(customerChance(0.5)).toBe(1);
    expect(customerChance(2)).toBeCloseTo(0.5);
    expect(customerChance(3)).toBeCloseTo(1 / 6);
    expect(customerChance(1)).toBeGreaterThan(customerChance(2));
  });

  it("an informed trader only trades against a mispriced market", () => {
    const dice = [6, 1, 1];
    // Force the informed branch: the first draw decides who trades.
    const informed = () => 0.1;
    const fill = playStage(0, { bid: 10, ask: 11 }, dice, informed);
    expect(fill.counterparty).toBe("informed");
    expect(fill.theirFair).toBe(13);
    expect(fill.side).toBe("buy");
    expect(fill.price).toBe(11);
    const passed = playStage(0, { bid: 12.5, ask: 13.5 }, dice, informed);
    expect(passed.side).toBeNull();
  });

  it("scores fills against the settled sum", () => {
    const sold: Fill = { stage: 0, quote: { bid: 10, ask: 11 }, counterparty: "customer", theirFair: null, side: "buy", price: 11 };
    const bought: Fill = { ...sold, side: "sell", price: 10 };
    expect(fillPnl(sold, 8)).toBe(3);
    expect(fillPnl(bought, 8)).toBe(-2);
    expect(roundPnl([sold, bought], [3, 3, 2])).toBe(1);
    expect(position([sold, bought, sold])).toBe(-1);
  });

  it("a centred two-wide market earns an edge; a lazy or tight one does not", () => {
    const play = (quoteFor: (fair: number) => { bid: number; ask: number }) => {
      const rand = seededRandom(42);
      let pnl = 0;
      let edge = 0;
      const games = 6000;
      for (let g = 0; g < games; g++) {
        const dice = rollDice(rand);
        const fills = [0, 1, 2].map((stage) => playStage(stage, quoteFor(fairValue(dice.slice(0, stage))), dice, rand));
        pnl += roundPnl(fills, dice);
        edge += roundEdge(fills, dice);
      }
      return { pnl: pnl / games, edge: edge / games };
    };
    const centred = play((fair) => centredQuote(fair, 2));
    const tight = play((fair) => centredQuote(fair, 0.5));
    const lazy = play(() => ({ bid: 9.5, ask: 11.5 }));
    // Expected edge for the centred market is about +0.62 a round.
    expect(centred.edge).toBeGreaterThan(0.45);
    expect(centred.pnl).toBeGreaterThan(0.3);
    expect(tight.edge).toBeLessThan(0);
    expect(lazy.edge).toBeLessThan(centred.edge - 0.25);
  });

  it("edge prices a fill against the best information in the trade", () => {
    const dice = [6, 1, 1];
    const customer: Fill = { stage: 0, quote: { bid: 10, ask: 11 }, counterparty: "customer", theirFair: null, side: "buy", price: 11 };
    expect(fillEdge(customer, dice)).toBe(0.5);
    const informed: Fill = { ...customer, counterparty: "informed", theirFair: 13 };
    expect(fillEdge(informed, dice)).toBe(-2);
  });

  it("centredQuote lands on the half-point grid", () => {
    expect(centredQuote(10.5, 1)).toEqual({ bid: 10, ask: 11 });
    expect(centredQuote(13, 2)).toEqual({ bid: 12, ask: 14 });
    expect(signed(1.5)).toBe("+1.5");
    expect(signed(-2)).toBe("−2");
    expect(signed(0)).toBe("0");
  });
});

describe("daily puzzles", () => {
  it("every puzzle has a unique id, a worked solution and an answer it accepts", () => {
    const ids = PUZZLES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PUZZLES) {
      expect(p.solution.length, p.id).toBeGreaterThan(0);
      expect(p.prompt.length, p.id).toBeGreaterThan(0);
      expect(Number.isFinite(p.answer), p.id).toBe(true);
      const typed = p.unit === "percent" ? String(p.answer) : String(Math.round(p.answer * 10000) / 10000);
      expect(isCorrectAnswer(p, typed), `${p.id} accepts ${typed}`).toBe(true);
    }
  });

  it("has at least six weeks of puzzles", () => {
    expect(PUZZLES.length).toBeGreaterThanOrEqual(40);
  });

  it("checks the exact math of the trickier answers", () => {
    const byId = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));
    expect(byId["at-least-one-six"].answer).toBeCloseTo(1 - (5 / 6) ** 4, 12);
    expect(byId["max-of-two-dice"].answer).toBeCloseTo(161 / 36, 12);
    expect(byId["min-of-two-dice"].answer + byId["max-of-two-dice"].answer).toBeCloseTo(7, 12);
    expect(byId["every-face"].answer).toBeCloseTo(6 * (1 + 1 / 2 + 1 / 3 + 1 / 4 + 1 / 5 + 1 / 6), 12);
    expect(byId["reroll-twice"].answer).toBeCloseTo(11 / 6 + (4 / 6) * 4.25, 12);
    expect(byId["flagged-trade"].answer).toBeCloseTo(90 / 981, 12);
  });

  it("counts three-dice sums of ten by brute force", () => {
    let ways = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) if (a + b + c === 10) ways++;
    const p = PUZZLES.find((x) => x.id === "three-dice-ten")!;
    expect(ways / 216).toBeCloseTo(p.answer, 12);
  });

  it("parses the ways students write answers", () => {
    expect(parseAnswer("1/4")).toBe(0.25);
    expect(parseAnswer("25%")).toBe(0.25);
    expect(parseAnswer("-25%", "percent")).toBe(-25);
    expect(parseAnswer("−0.5")).toBe(-0.5);
    expect(parseAnswer("$1,331")).toBe(1331);
    expect(parseAnswer("1/0")).toBeNull();
    expect(parseAnswer("abc")).toBeNull();
  });

  it("accepts a three-place decimal but not a sloppy one", () => {
    const p = PUZZLES.find((x) => x.id === "at-least-one-six")!;
    expect(isCorrectAnswer(p, "0.518")).toBe(true);
    expect(isCorrectAnswer(p, "671/1296")).toBe(true);
    expect(isCorrectAnswer(p, "0.52")).toBe(false);
  });

  it("numbers days from the epoch and cycles through the bank", () => {
    expect(puzzleNumberFor("2026-11-20")).toBe(1);
    expect(puzzleNumberFor("2026-11-30")).toBe(11);
    expect(puzzleNumberFor("2026-01-01")).toBe(1);
    expect(dateForPuzzle(11)).toBe("2026-11-30");
    expect(puzzleByNumber(1).id).toBe(PUZZLES[0].id);
    expect(puzzleByNumber(PUZZLES.length + 1).id).toBe(PUZZLES[0].id);
  });
});

describe("train storage", () => {
  it("keeps the best score and logs the day", () => {
    let { state, newBest } = applyDrillScore(EMPTY_TRAIN, "market", 4, "2026-11-30");
    expect(newBest).toBe(true);
    ({ state, newBest } = applyDrillScore(state, "market", 2, "2026-12-01"));
    expect(newBest).toBe(false);
    expect(state.best.market).toBe(4);
    expect(state.days).toEqual(["2026-11-30", "2026-12-01"]);
  });

  it("records a puzzle once", () => {
    const a = applyPuzzleSolve(EMPTY_TRAIN, "first-six", "2026-11-30");
    const b = applyPuzzleSolve(a, "first-six", "2026-12-02");
    expect(b.solved["first-six"]).toBe("2026-11-30");
  });

  it("counts a streak that is still alive from yesterday", () => {
    expect(trainStreak(["2026-11-28", "2026-11-29"], "2026-11-30")).toBe(2);
    expect(trainStreak(["2026-11-28", "2026-11-29", "2026-11-30"], "2026-11-30")).toBe(3);
    expect(trainStreak(["2026-11-27"], "2026-11-30")).toBe(0);
  });

  it("survives junk in storage", () => {
    expect(parseTrain("not json")).toEqual(EMPTY_TRAIN);
    expect(parseTrain(JSON.stringify({ best: { market: "x", "sprint-trader": 31 }, days: ["bad", "2026-11-30"] }))).toEqual({
      best: { "sprint-trader": 31 },
      solved: {},
      days: ["2026-11-30"],
    });
  });
});

describe("share and challenge links", async () => {
  const share = await import("./share");

  it("accepts only sane challenge scores", () => {
    expect(share.parseSprintBeat("34")).toBe(34);
    expect(share.parseSprintBeat("0")).toBeNull();
    expect(share.parseSprintBeat("9999")).toBeNull();
    expect(share.parseSprintBeat("<script>")).toBeNull();
    expect(share.parseMarketBeat("2.5")).toBe(2.5);
    expect(share.parseMarketBeat("-1")).toBe(-1);
    expect(share.parseMarketBeat("2.55")).toBeNull();
    expect(share.parseMode("trader")).toBe("trader");
    expect(share.parseMode("god")).toBeNull();
  });

  it("builds challenge links that round-trip through the parsers", () => {
    const url = new URL(share.sprintChallengeUrl(34, "trader"));
    expect(share.parseSprintBeat(url.searchParams.get("beat") ?? undefined)).toBe(34);
    expect(url.searchParams.get("mode")).toBe("trader");
    const m = new URL(share.marketChallengeUrl(2.4999));
    expect(share.parseMarketBeat(m.searchParams.get("beat") ?? undefined)).toBe(2.5);
    expect(share.cardImagePath({ drill: "sprint", beat: 34, mode: "trader" })).toBe("/api/og/train?d=sprint&beat=34&mode=trader");
  });

  it("never puts the puzzle's answer in a share", () => {
    for (let n = 1; n <= PUZZLES.length; n++) {
      const p = puzzleByNumber(n);
      const text = share.puzzleShareText({ n, tries: 2, hinted: false, streak: 3 });
      expect(text).toContain(`#${n}`);
      expect(text).not.toContain(p.answerText);
      expect(text).not.toContain(p.title);
    }
    expect(share.puzzleShareText({ n: 1, tries: 1, hinted: true, streak: 1 })).toBe("StrikeLab Daily #1 · Expected value\nSolved first try, with a hint");
  });
});
